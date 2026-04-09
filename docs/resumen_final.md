# Neckly — Resumen Final de Implementación

## Arquitectura

```mermaid
graph TD
    A[TherapyProvider] --> B[useTherapy]
    A --> C[useColors]
    A --> D[useHaptic]
    B --> E[Control - index.tsx]
    B --> F[Historial - history.tsx]
    B --> G[Ajustes - settings.tsx]
    C --> E
    C --> F
    C --> G
    C --> H[Tab Layout]
    D --> E
    D --> G
```

## Archivos Clave

| Archivo | Propósito |
|---------|-----------|
| [TherapyContext.tsx](file:///c:/Users/jcastro/dev/app-luis/app/context/TherapyContext.tsx) | Estado global: BLE, TENS, sesiones, settings |
| [colors.ts](file:///c:/Users/jcastro/dev/app-luis/app/constants/colors.ts) | Paletas `dark` y `light` con 30+ tokens semánticos |
| [useColors.ts](file:///c:/Users/jcastro/dev/app-luis/app/hooks/useColors.ts) | Hook que retorna la paleta activa según `darkMode` |
| [useHaptic.ts](file:///c:/Users/jcastro/dev/app-luis/app/hooks/useHaptic.ts) | Hook de vibración con 5 niveles, respeta setting |
| [index.tsx](file:///c:/Users/jcastro/dev/app-luis/app/app/(tabs)/index.tsx) | Pantalla de Control (gauge, modos, iniciar/pausar/terminar) |
| [history.tsx](file:///c:/Users/jcastro/dev/app-luis/app/app/(tabs)/history.tsx) | Historial con datos reales, gráfico semanal |
| [settings.tsx](file:///c:/Users/jcastro/dev/app-luis/app/app/(tabs)/settings.tsx) | Ajustes: BLE, timer, intensidad, preferencias |
| [_layout.tsx](file:///c:/Users/jcastro/dev/app-luis/app/app/_layout.tsx) | Root layout con ThemeProvider dinámico |

## Sistema de Colores Dinámico

Todos los colores de la app se definen en `constants/colors.ts` con dos paletas:
- **Dark** → fondo `#101c22`, cards `#1c2327`, acentos `#13a4ec`
- **Light** → fondo `#f1f5f9`, cards `#ffffff`, acentos `#0d8ecf`

El toggle de Modo Oscuro en Ajustes cambia toda la UI en tiempo real.

## Flujo de Sesión

1. **INICIAR TERAPIA** → inicia TENS + grabación
2. **PAUSAR TERAPIA** → pausa TENS, sesión sigue corriendo
3. **TERMINAR SESIÓN** → detiene TENS + graba `SessionRecord` al historial

Datos guardados por sesión: `id`, `startedAt`, `durationSecs`, `avgIntensityPct`, `maxIntensityPct`, `pulseMode`

## Preferencias Funcionales

- **Vibración háptica**: `expo-haptics` — light/medium/heavy/warning en todos los botones
- **Modo oscuro**: Cambia colores de todas las pantallas, tab bar, status bar y navigation theme

## Pendientes para Producción

- **Development Build** necesario para probar BLE real con ESP32
- Personalizar `assets/images/splash.png` con el logo final de Neckly
- Agregar animaciones de transición entre modos claro/oscuro
