import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Platform, PermissionsAndroid, Alert } from 'react-native';
import { BleManager, Device } from 'react-native-ble-plx';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { encode } from 'base-64';

const SERVICE_UUID = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const RX_UUID = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';
const DEVICE_NAME = 'TENS_ESP32';
const SCAN_TIMEOUT_MS = 15000;

// ── Types ──
export type SessionRecord = {
  id: string;
  startedAt: string;
  durationSecs: number;
  avgIntensityPct: number;
  maxIntensityPct: number;
  pulseMode: number;
};

type Settings = {
  hapticFeedback: boolean;
  darkMode: boolean;
  autoStopTimer: number;
  maxIntensityLimit: number;
};

type TherapyContextType = {
  device: Device | null;
  isConnected: boolean;
  isScanning: boolean;
  bleError: string | null;
  scanAndConnect: () => void;
  disconnectDevice: () => void;
  tensActive: boolean;
  sessionActive: boolean;
  motorsActive: boolean;
  intensity: number;
  pulseMode: number;
  toggleTens: (active: boolean) => void;
  toggleMotors: (active: boolean) => void;
  setIntensityLevel: (level: number) => void;
  setPulseModeLevel: (mode: number) => void;
  endSession: () => void;
  settings: Settings;
  updateSettings: (s: Partial<Settings>) => void;
  sessions: SessionRecord[];
  clearSessions: () => void;
};

const defaultSettings: Settings = {
  hapticFeedback: true,
  darkMode: true,
  autoStopTimer: 20,
  maxIntensityLimit: 80,
};

const STORAGE_KEY_SETTINGS = '@neckly_settings';
const STORAGE_KEY_SESSIONS = '@neckly_sessions';

const TherapyContext = createContext<TherapyContextType | null>(null);

let manager: BleManager | null = null;
try {
  manager = new BleManager();
} catch (e) {
  console.warn('BLE Native Module not found! Running in Mock Mode (Expo Go).');
}

// ── Request Android BLE permissions ──
async function requestBlePermissions(): Promise<boolean> {
  if (Platform.OS === 'ios') return true;

  const apiLevel = Platform.Version;

  if (typeof apiLevel === 'number' && apiLevel >= 31) {
    // Android 12+ (API 31+)
    const result = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    ]);
    const allGranted =
      result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.GRANTED &&
      result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED &&
      result[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;

    if (!allGranted) {
      Alert.alert(
        'Permisos requeridos',
        'Neckly necesita permisos de Bluetooth y Ubicación para buscar el dispositivo TENS.',
      );
    }
    return allGranted;
  } else {
    // Android 11 and below
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'Permiso de ubicación',
        message: 'Neckly necesita acceso a la ubicación para buscar dispositivos Bluetooth.',
        buttonPositive: 'Aceptar',
      },
    );
    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      Alert.alert('Permiso denegado', 'No se puede buscar dispositivos sin el permiso de ubicación.');
    }
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }
}

export const TherapyProvider = ({ children }: { children: React.ReactNode }) => {
  const [device, setDevice] = useState<Device | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [bleError, setBleError] = useState<string | null>(null);

  const [tensActive, setTensActive] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [motorsActive, setMotorsActive] = useState(false);
  const [intensity, setIntensity] = useState(25);
  const [pulseMode, setPulseMode] = useState(0);

  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);

  const sessionStart = useRef<Date | null>(null);
  const intensitySamples = useRef<number[]>([]);
  const sampleInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const scanTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Load persisted data ──
  useEffect(() => {
    const load = async () => {
      try {
        const [sData, hData] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_SETTINGS),
          AsyncStorage.getItem(STORAGE_KEY_SESSIONS),
        ]);
        if (sData) setSettings(JSON.parse(sData));
        if (hData) setSessions(JSON.parse(hData));
      } catch {
        console.warn('AsyncStorage not available, using defaults.');
      }
    };
    load();
  }, []);

  // ── Persist helpers ──
  const persistSettings = async (s: Settings) => {
    try { await AsyncStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(s)); } catch {}
  };
  const persistSessions = async (list: SessionRecord[]) => {
    try { await AsyncStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(list)); } catch {}
  };

  const updateSettings = (patch: Partial<Settings>) => {
    const updated = { ...settings, ...patch };
    setSettings(updated);
    persistSettings(updated);
  };

  const clearSessions = () => {
    setSessions([]);
    persistSessions([]);
  };

  // ── BLE write ──
  const sendCommand = async (cmd: string) => {
    if (device && isConnected && manager) {
      try {
        // ESP32 RX characteristic uses PROPERTY_WRITE (with response)
        await manager.writeCharacteristicWithResponseForDevice(
          device.id, SERVICE_UUID, RX_UUID, encode(cmd),
        );
      } catch (err) {
        console.error('BLE Write Error:', err);
      }
    }
  };

  // ── Session recording ──
  const startRecording = () => {
    sessionStart.current = new Date();
    intensitySamples.current = [intensity];
    sampleInterval.current = setInterval(() => {
      intensitySamples.current.push(intensity);
    }, 2000);
  };

  const stopRecording = () => {
    if (sampleInterval.current) {
      clearInterval(sampleInterval.current);
      sampleInterval.current = null;
    }
    const start = sessionStart.current;
    if (!start) return;

    const durationSecs = Math.round((Date.now() - start.getTime()) / 1000);
    if (durationSecs < 3) return;

    const samples = intensitySamples.current;
    const avgRaw = samples.reduce((a, b) => a + b, 0) / (samples.length || 1);
    const maxRaw = Math.max(...samples);

    const record: SessionRecord = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      startedAt: start.toISOString(),
      durationSecs,
      avgIntensityPct: Math.round((avgRaw / 255) * 100),
      maxIntensityPct: Math.round((maxRaw / 255) * 100),
      pulseMode,
    };

    const updated = [record, ...sessions];
    setSessions(updated);
    persistSessions(updated);
    sessionStart.current = null;
    intensitySamples.current = [];
  };

  // ── TENS actions ──
  const toggleTens = (active: boolean) => {
    if (active && !sessionActive) {
      startRecording();
      setSessionActive(true);
    }
    setTensActive(active);
    sendCommand(`T${active ? '1' : '0'}`);
  };

  const endSession = () => {
    setTensActive(false);
    sendCommand('T0');
    stopRecording();
    setSessionActive(false);
  };

  const toggleMotors = (active: boolean) => {
    setMotorsActive(active);
    sendCommand(`M${active ? '1' : '0'}`);
  };

  const setIntensityLevel = (level: number) => {
    const clamped = Math.min(Math.max(level, 0), 255);
    const limit = (settings.maxIntensityLimit / 100) * 255;
    const bounded = Math.round(Math.min(clamped, limit));
    setIntensity(bounded);
    sendCommand(`D${bounded}`);
  };

  const setPulseModeLevel = (mode: number) => {
    setPulseMode(mode);
    sendCommand(`P${mode}`);
  };

  // ── BLE scanning with permissions ──
  const scanAndConnect = async () => {
    setBleError(null);

    if (!manager) {
      const msg = 'Bluetooth no disponible. ¿Estás usando Expo Go? Necesitas un build nativo.';
      setBleError(msg);
      Alert.alert('BLE no disponible', msg);
      return;
    }

    // Check BLE state
    const state = await manager.state();
    if (state !== 'PoweredOn') {
      const msg = 'Bluetooth está apagado. Actívalo en los ajustes del dispositivo.';
      setBleError(msg);
      Alert.alert('Bluetooth apagado', msg);
      return;
    }

    // Request permissions
    const hasPermission = await requestBlePermissions();
    if (!hasPermission) {
      setBleError('Permisos de Bluetooth denegados.');
      return;
    }

    // Start scanning
    setIsScanning(true);
    console.log('BLE: Iniciando escaneo...');

    manager.startDeviceScan(
      null, // No filter by UUID — ESP32 may not advertise it
      { allowDuplicates: false },
      (error, scannedDevice) => {
        if (error) {
          console.warn('BLE Scan Error:', error);
          setBleError(`Error de escaneo: ${error.message}`);
          setIsScanning(false);
          return;
        }

        console.log(`BLE: Dispositivo encontrado: ${scannedDevice?.name ?? scannedDevice?.localName ?? 'sin nombre'} (${scannedDevice?.id})`);

        const name = scannedDevice?.name ?? scannedDevice?.localName;
        if (name === DEVICE_NAME) {
          console.log('BLE: ¡TENS_ESP32 encontrado! Conectando...');
          manager!.stopDeviceScan();
          if (scanTimeout.current) { clearTimeout(scanTimeout.current); scanTimeout.current = null; }
          setIsScanning(false);
          connectToDevice(scannedDevice!);
        }
      },
    );

    // Timeout
    scanTimeout.current = setTimeout(() => {
      manager?.stopDeviceScan();
      setIsScanning(false);
      if (!isConnected) {
        const msg = `No se encontró "${DEVICE_NAME}" en ${SCAN_TIMEOUT_MS / 1000}s. Verifica que el ESP32 esté encendido.`;
        setBleError(msg);
        Alert.alert('Dispositivo no encontrado', msg);
      }
    }, SCAN_TIMEOUT_MS);
  };

  const connectToDevice = async (d: Device) => {
    try {
      console.log('BLE: Conectando a', d.id);
      const connected = await d.connect({ timeout: 10000 });
      setDevice(connected);

      console.log('BLE: Descubriendo servicios...');
      await connected.discoverAllServicesAndCharacteristics();

      setIsConnected(true);
      setBleError(null);
      console.log('BLE: ¡Conectado exitosamente!');

      manager?.onDeviceDisconnected(d.id, (error) => {
        console.log('BLE: Dispositivo desconectado', error?.message);
        setIsConnected(false);
        setDevice(null);
        setTensActive(false);
      });
    } catch (e: any) {
      const msg = `Error al conectar: ${e?.message ?? 'desconocido'}`;
      console.error('BLE:', msg);
      setBleError(msg);
      Alert.alert('Error de conexión', msg);
    }
  };

  const disconnectDevice = async () => {
    try {
      if (device && manager) {
        await manager.cancelDeviceConnection(device.id);
      }
    } catch (e) {
      console.warn('BLE disconnect error:', e);
    } finally {
      setIsConnected(false);
      setDevice(null);
      setTensActive(false);
    }
  };

  return (
    <TherapyContext.Provider value={{
      device, isConnected, isScanning, bleError, scanAndConnect, disconnectDevice,
      tensActive, sessionActive, motorsActive, intensity, pulseMode,
      toggleTens, toggleMotors, setIntensityLevel, setPulseModeLevel, endSession,
      settings, updateSettings,
      sessions, clearSessions,
    }}>
      {children}
    </TherapyContext.Provider>
  );
};

export const useTherapy = () => {
  const ctx = useContext(TherapyContext);
  if (!ctx) throw new Error('useTherapy must be used inside TherapyProvider');
  return ctx;
};
