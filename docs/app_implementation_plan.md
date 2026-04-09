# Plan de Implementación de App de Electrostimulación (Terapia TENS)

Este documento describe el plan para desarrollar la aplicación móvil de terapia de electroestimulación en React Native con Expo, tomando como referencia los diseños proporcionados en los archivos HTML (`Settings`, `Therapy Intensity Control`, `Session History` y `User Profile`).

## Requisitos y Configuración Inicial

1. **Inicializar Proyecto en Expo**
   - Ejecutaremos `npx create-expo-app@latest ./app` dentro de tu directorio `app-luis`.
   - Usaremos **Expo Router** para la navegación (basada en archivos), que es la forma más sencilla y moderna en Expo.

2. **Arquitectura Sencilla y Persistencia de Datos**
   Para mantener el proyecto fácil de mantener y escalar, usaremos la siguiente estructura básica dentro de la carpeta `app/`:
   - `app/(tabs)/`: 3 Pantallas principales (Control, History, Settings).
   - `components/`: Componentes reutilizables simples (botones, tarjetas, iconos).
   - `constants/`: Archivos para guardar colores y temas.
   - **Manejo de Estado y Persistencia**: Usaremos el `React Context API` y `useState` nativos para el estado. Además, integraremos `AsyncStorage` (o `expo-secure-store`) para **guardar localmente todas las configuraciones** del usuario (como Dark Mode, Haptic Feedback, Preferencias de Sesión, etc.), de modo que estas se conserven al cerrar la aplicación.

3. **Integración con Stitch MCP**
   - El proyecto Stitch (ID: `16401008699669032068`) ya está creado.
   - Usaremos Stitch para procesar los diseños visuales de las tres pantallas.

4. **Styling: NativeWind (Opcional pero Recomendado)**
   - Debido a que tus diseños HTML originales utilizan Tailwind CSS, utilizar **NativeWind** (Tailwind para React Native) es la forma más rápida y directa de adaptar tus estilos. 

## User Review Required

> [!IMPORTANT]  
> **Revisión del Plan Final**  
> Hemos reducido las pantallas a solo tres y añadido la directriz de guardar permanentemente la configuración del usuario en la memoria local. Si estás listo, procederé a crear la base del código.

## Proposed Changes

### 1. Funcionalidad Base y Estructura

- Creación de la app base con `create-expo-app`.
- Instalación de `@react-native-async-storage/async-storage` para la persistencia.
- Configuración de Expo Router con el layout de pestañas (Tabs).
- Instalación de `nativewind` (Tailwind CSS adaptado a React Native).

### 2. Navegación (Bottom Tab Navigator)

Implementaremos **exclusivamente 3 pantallas** (utilizando `app/(tabs)/_layout.tsx`):
- `index.tsx`: Control de Terapia.
- `history.tsx`: Historial de sesiones.
- `settings.tsx`: Configuración y Conectividad.
*(El resto de diseños provistos, como el de Perfil, serán ignorados).*

### 3. Integración Bluetooth (ESP32)

Implementaremos la comunicación BLE utilizando `react-native-ble-plx` (o alternativamente la API BLE para Expo). Esto requiere el uso de *Expo Dev Client* (Custom Build). 

De acuerdo al código del ESP32 proporcionado, la app se conectará con:
- **Nombre:** `TENS_ESP32`
- **Service UUID:** `6e400001-b5a3-f393-e0a9-e50e24dcca9e`
- **RX UUID (Escritura):** `6e400002-b5a3-f393-e0a9-e50e24dcca9e`
- **Comandos a soportar:**
  - `T1`/`T0`: Encender/Apagar TENS.
  - `M1`/`M0`: Encender/Apagar Motores.
  - `D0` a `D255`: Control de intensidad (Duty Cycle).
  - `P0` a `P3`: Modos de pulso (Continuo, Látigo, Aguja, Hormiga).

## Open Questions

- **Configuración de Expo Build:** Dado que incluiremos Bluetooth real (`react-native-ble-plx`), la app no podrá correr en el Expo Go tradicional y necesitaremos generar un Development Build (`npx expo run:android` o IOS). ¿Estás de acuerdo con este enfoque?

## Verification Plan

### Automated Tests
- Arrancar la aplicación de Expo localmente y compilar el Development Build.

### Manual Verification
- Navegar a la pantalla de Ajustes, modificar valores y reiniciar la app para confirmar que la configuración se mantiene guardada.
- Conectar físicamente el ESP32 (`TENS_ESP32`) utilizando la app y enviar los comandos de modo de pulso y encendido para verificar la respuesta del hardware.
