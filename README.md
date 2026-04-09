# Neckly — App de Terapia TENS con ESP32

Aplicación móvil de electroestimulación (TENS) desarrollada en React Native con Expo, diseñada para controlar un dispositivo ESP32 vía Bluetooth Low Energy (BLE).

## Descripción

Neckly permite al usuario conectarse a un dispositivo TENS basado en ESP32, controlar la estimulación eléctrica, motores de vibración, intensidad y modos de pulso desde su celular Android.

## Tecnologías

- **React Native** 0.81 + **Expo SDK 54**
- **Expo Router** (navegación basada en archivos)
- **react-native-ble-plx** (comunicación Bluetooth Low Energy)
- **react-native-reanimated** (animaciones)
- **AsyncStorage** (persistencia local)
- **TypeScript**

## Estructura del Proyecto

```
app/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx          # Pantalla de Control (TENS, motores, intensidad, modos)
│   │   ├── history.tsx        # Historial de sesiones con filtros y exportación CSV
│   │   ├── settings.tsx       # Ajustes (BLE, temporizador, preferencias)
│   │   └── _layout.tsx        # Layout de tabs
│   ├── _layout.tsx            # Root layout (TherapyProvider, animación de tema)
│   └── modal.tsx
├── components/
│   ├── app-splash-screen.tsx  # Pantalla de carga animada (3s)
│   └── ui/                    # Componentes UI reutilizables
├── context/
│   └── TherapyContext.tsx      # Estado global: BLE, TENS, sesiones, settings
├── constants/
│   └── colors.ts              # Paletas dark/light con tokens semánticos
├── hooks/
│   ├── useColors.ts           # Hook de paleta activa según darkMode
│   └── useHaptic.ts           # Hook de vibración háptica
├── assets/images/             # Logos e iconos de la app
└── types/
    └── base-64.d.ts           # Declaración de tipos para base-64
```

## Comunicación BLE con ESP32

### Dispositivo
- **Nombre BLE:** `TENS_ESP32`
- **Service UUID:** `6e400001-b5a3-f393-e0a9-e50e24dcca9e`
- **RX UUID (escritura):** `6e400002-b5a3-f393-e0a9-e50e24dcca9e`
- **TX UUID (notificaciones):** `6e400003-b5a3-f393-e0a9-e50e24dcca9e`

### Comandos

| Comando | Descripción |
|---------|-------------|
| `T1` / `T0` | Encender / Apagar estimulación TENS |
| `M1` / `M0` | Encender / Apagar motores de vibración |
| `D0` a `D255` | Nivel de intensidad (duty cycle PWM) |
| `P0` | Modo Continuo |
| `P1` | Modo Látigo |
| `P2` | Modo Aguja |
| `P3` | Modo Hormiga |

### Firmware ESP32
El código del firmware se encuentra en `docs/codigo_esp32.c`. Usa la librería BLE de Arduino con un servicio UART (Nordic UART Service).

## Pantallas

### Control (index.tsx)
- Toggle de Estimulación TENS (T1/T0)
- Toggle de Motores de Vibración (M1/M0)
- Gauge circular de intensidad con botones +/-
- Selector de modo de pulso (4 modos)
- Temporizador de sesión con auto-stop
- Botón de terminar sesión

### Historial (history.tsx)
- Gráfico semanal de tiempo de terapia
- Filtros rápidos: Hoy, 7 días, 30 días, Todo
- Ordenamiento: más recientes / más antiguas
- Exportación CSV vía Share nativo
- Datos por sesión: duración, intensidad promedio/máxima, modo de pulso

### Ajustes (settings.tsx)
- Conexión/desconexión BLE con feedback de errores
- Temporizador de parada automática
- Límite de intensidad máxima
- Toggle de vibración háptica
- Toggle de modo oscuro
- Sección "Acerca de" con logo institucional

## Configuración de Producción

### Identificadores
- **iOS:** `com.luis.neckly`
- **Android:** `com.luis.neckly`

### Permisos Android
- `BLUETOOTH`, `BLUETOOTH_ADMIN`
- `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`
- `ACCESS_FINE_LOCATION`

La app solicita permisos en runtime antes de escanear (obligatorio en Android 12+).

## Generar APK

### Requisitos
- Node.js
- Android Studio con SDK Platform 36, Build-Tools 36, NDK 27.1

### Pasos

```bash
# 1. Instalar dependencias
cd app
npm install

# 2. Generar proyecto nativo Android
npx expo prebuild --platform android --clean

# 3. Compilar APK release
.\android\gradlew.bat assembleRelease -p android
```

El APK queda en:
```
app/android/app/build/outputs/apk/release/app-release.apk
```

### Build en la nube (alternativa)
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

## Requisitos para probar BLE

- APK compilado instalado (no funciona en Expo Go)
- Dispositivo Android físico (no emulador)
- Bluetooth y Ubicación activados
- ESP32 encendido con firmware `TENS_ESP32`
- Permisos de Bluetooth y ubicación concedidos

## Documentación adicional

- `docs/app_implementation_plan.md` — Plan de implementación original
- `docs/resumen_final.md` — Resumen de arquitectura
- `docs/pendientes_produccion.md` — Checklist de producción
- `docs/codigo_esp32.c` — Firmware del ESP32
