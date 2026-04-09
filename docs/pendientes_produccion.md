# Neckly — Pendientes y Guía de Producción

Este documento detalla los pasos técnicos necesarios para finalizar la aplicación y realizar pruebas reales con el hardware ESP32.

## 1. Pruebas de Hardware (BLE)
Actualmente, la aplicación funciona en **Modo Mock** dentro de Expo Go debido a que las librerías nativas de Bluetooth (`react-native-ble-plx`) no son compatibles con el cliente estándar de Expo.

### Pasos necesarios:
- **Generar un Development Build**: Es obligatorio para usar Bluetooth.
  ```bash
  npx expo run:android
  # o
  npx expo run:ios
  ```
- **Validación de Comandos**: Confirmar que los comandos enviados en `TherapyContext.tsx` coinciden exactamente con la lógica del firmware ESP32:
  - `T1` / `T0`: Encendido/Apagado TENS.
  - `D[0-255]`: Nivel de intensidad.
  - `P[0-3]`: Modos de pulso.
  - `M1` / `M0`: Motores de vibración (si aplica al prototipo actual).

## 2. Persistencia de Datos
Aunque se implementó `AsyncStorage`, su fiabilidad en Expo Go puede ser limitada.
- **Validación en Build Nativo**: Verificar que las sesiones del historial y los ajustes (Dark Mode, Haptics) persistan correctamente después de cerrar y abrir la app en un dispositivo real.
- **Cifrado**: Para una versión final de producción, considerar migrar a `expo-secure-store` si se manejan datos sensibles del usuario.

## 3. Identidad Visual y Assets
- **Logo e Iconos**: Se deben generar y reemplazar los archivos en `assets/images/`:
  - `icon.png`: Icono de la app.
  - `adaptive-icon.png`: Para Android.
  - `favicon.png`: Para web (si se habilita).
- **Splash Screen**: La imagen actual `splash.png` fue generada por IA. Se recomienda una versión vectorial (.svg o .png de alta resolución) escalada correctamente para diferentes densidades de pantalla.

## 4. Mejoras de UI/UX (Opcionales)
- **Animaciones de Tema**: Implementar `react-native-reanimated` para que la transición entre Modo Claro y Oscuro sea suave (fade).
- **Filtros de Historial**: La interfaz tiene botones para "Sesiones más antiguas" y "Filtro de calendario", pero la lógica de filtrado por rango de fechas aún no está conectada a la base de datos local.
- **Exportación de Datos**: Añadir una función para que el usuario pueda exportar su historial de terapia en formato CSV o PDF.

## 5. Publicación
- **Configuración de App Store / Play Store**:
  - Definir el `bundleIdentifier` (ej: `com.luis.neckly`) en `app.json`.
  - Configurar permisos de ubicación y bluetooth en el `Info.plist` (iOS) y `AndroidManifest.xml` (Android) mediante plugins de Expo.

---
**Contacto técnico:** Esta documentación debe ser entregada al desarrollador encargado de la compilación final.
