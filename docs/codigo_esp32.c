#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

// --- Definición de Pines ---
const int pinPulso = 8; 
const int pinMOTOR1 = 6; 
const int pinMOTOR2 = 7; 
const int pinMOTOR3 = 5; 

// --- Configuración del PWM ---
const int frecuencia = 100000; 
const int resolucion = 8;
int dutyActual = 25;      
bool tensActivo = false;  

// --- Variables de Bluetooth ---
BLEServer *pServer = NULL;
BLECharacteristic * pTxCharacteristic;
bool deviceConnected = false;
bool oldDeviceConnected = false;

// --- Variables de Modos de Pulso ---
int modoPulso = 0; // 0=Continuo, 1=Látigo, 2=Aguja, 3=Hormiga
unsigned long previousMillis = 0;
bool pulsoEstadoAlto = false;
int contadorHormiga = 0;

// UUIDs
#define SERVICE_UUID           "6e400001-b5a3-f393-e0a9-e50e24dcca9e" 
#define CHARACTERISTIC_UUID_RX "6e400002-b5a3-f393-e0a9-e50e24dcca9e" 
#define CHARACTERISTIC_UUID_TX "6e400003-b5a3-f393-e0a9-e50e24dcca9e" 

class MyServerCallbacks: public BLEServerCallbacks {
    void onConnect(BLEServer* pServer) { deviceConnected = true; };
    void onDisconnect(BLEServer* pServer) {
      deviceConnected = false;
      ledcWrite(pinPulso, 0);
      digitalWrite(pinMOTOR1, LOW);
      digitalWrite(pinMOTOR2, LOW);
      digitalWrite(pinMOTOR3, LOW);
      tensActivo = false;
    }
};

class MyCallbacks: public BLECharacteristicCallbacks {
    void onWrite(BLECharacteristic *pCharacteristic) {
      String rxValue = pCharacteristic->getValue().c_str();
      if (rxValue.length() > 0) {
        rxValue.trim(); 
        char comando = rxValue.charAt(0); 

        // 1. Control TENS (T1/T0)
        if (comando == 'T' || comando == 't') {
          tensActivo = (rxValue.charAt(1) == '1');
          if (!tensActivo) ledcWrite(pinPulso, 0); 
          Serial.println(tensActivo ? "TENS Encendido" : "TENS Apagado");
        } 
        // 2. Control Motores (M1/M0)
        else if (comando == 'M' || comando == 'm') {
          bool motorActivo = (rxValue.charAt(1) == '1');
          digitalWrite(pinMOTOR1, motorActivo ? HIGH : LOW);
          digitalWrite(pinMOTOR2, motorActivo ? HIGH : LOW);
          digitalWrite(pinMOTOR3, motorActivo ? HIGH : LOW);
          Serial.println(motorActivo ? "Motores Encendidos" : "Motores Apagados");
        }
        // 3. Control Intensidad (D0-D255)
        else if (comando == 'D' || comando == 'd') {
          int nuevoDuty = rxValue.substring(1).toInt();
          if (nuevoDuty >= 0 && nuevoDuty <= 255) {
            dutyActual = nuevoDuty;
            Serial.print("Intensidad: "); Serial.println(dutyActual);
          }
        }
        // 4. Modos de Pulso (P0, P1, P2, P3)
        else if (comando == 'P' || comando == 'p') {
          modoPulso = rxValue.substring(1).toInt();
          Serial.print("Modo de pulso cambiado a: "); Serial.println(modoPulso);
          // Reiniciar variables de tiempo
          previousMillis = millis(); 
          pulsoEstadoAlto = false;
          contadorHormiga = 0;
        }
      }
    }
};

void setup() {
  Serial.begin(115200);
  pinMode(pinMOTOR1, OUTPUT); pinMode(pinMOTOR2, OUTPUT); pinMode(pinMOTOR3, OUTPUT);
  digitalWrite(pinMOTOR1, LOW); digitalWrite(pinMOTOR2, LOW); digitalWrite(pinMOTOR3, LOW);

  ledcAttach(pinPulso, frecuencia, resolucion);
  ledcWrite(pinPulso, 0); 

  BLEDevice::init("TENS_ESP32");
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());

  BLEService *pService = pServer->createService(SERVICE_UUID);
  pTxCharacteristic = pService->createCharacteristic(CHARACTERISTIC_UUID_TX, BLECharacteristic::PROPERTY_NOTIFY);
  pTxCharacteristic->addDescriptor(new BLE2902());

  BLECharacteristic * pRxCharacteristic = pService->createCharacteristic(CHARACTERISTIC_UUID_RX, BLECharacteristic::PROPERTY_WRITE);
  pRxCharacteristic->setCallbacks(new MyCallbacks());

  pService->start();
  pServer->getAdvertising()->start();
  Serial.println("Esperando conexión...");
}

void loop() {
  // Manejo de conexión BLE
  if (!deviceConnected && oldDeviceConnected) {
    delay(500); pServer->startAdvertising(); oldDeviceConnected = deviceConnected;
  }
  if (deviceConnected && !oldDeviceConnected) oldDeviceConnected = deviceConnected;

  // LÓGICA DE PULSOS NO BLOQUEANTE
  if (tensActivo && deviceConnected) {
    unsigned long currentMillis = millis();

    switch (modoPulso) {
      case 0: // Continuo original
        ledcWrite(pinPulso, dutyActual);
        break;

      case 1: // Látigo (Golpe fuerte y rápido, pausa larga)
        if (currentMillis - previousMillis >= (pulsoEstadoAlto ? 100 : 900)) {
          previousMillis = currentMillis;
          pulsoEstadoAlto = !pulsoEstadoAlto;
          ledcWrite(pinPulso, pulsoEstadoAlto ? dutyActual : 0);
        }
        break;

      case 2: // Aguja (Pulsos muy rápidos y punzantes)
        if (currentMillis - previousMillis >= (pulsoEstadoAlto ? 20 : 50)) {
          previousMillis = currentMillis;
          pulsoEstadoAlto = !pulsoEstadoAlto;
          ledcWrite(pinPulso, pulsoEstadoAlto ? dutyActual : 0);
        }
        break;

      case 3: // Hormiga (Rafagas aleatorias o picor)
        if (currentMillis - previousMillis >= (pulsoEstadoAlto ? 30 : 40)) {
          previousMillis = currentMillis;
          pulsoEstadoAlto = !pulsoEstadoAlto;
          
          if (pulsoEstadoAlto) {
            contadorHormiga++;
            ledcWrite(pinPulso, dutyActual);
          } else {
            ledcWrite(pinPulso, 0);
            if (contadorHormiga > 5) { // Después de 5 "mordidas", pausa
              contadorHormiga = 0;
              previousMillis += 600; // Pausa extra de 600ms
            }
          }
        }
        break;
    }
  } else if (!tensActivo) {
    ledcWrite(pinPulso, 0); // Asegurar que esté apagado
  }
}