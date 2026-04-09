import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { BleManager, Device } from 'react-native-ble-plx';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { encode } from 'base-64';

const SERVICE_UUID = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const RX_UUID = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';

// ── Types ──
export type SessionRecord = {
  id: string;
  startedAt: string;   // ISO date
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
  // BLE
  device: Device | null;
  isConnected: boolean;
  isScanning: boolean;
  scanAndConnect: () => void;
  disconnectDevice: () => void;
  // TENS
  tensActive: boolean;
  sessionActive: boolean;
  motorsActive: boolean;
  intensity: number;
  pulseMode: number;
  // Actions
  toggleTens: (active: boolean) => void;
  toggleMotors: (active: boolean) => void;
  setIntensityLevel: (level: number) => void;
  setPulseModeLevel: (mode: number) => void;
  endSession: () => void;
  // Settings
  settings: Settings;
  updateSettings: (s: Partial<Settings>) => void;
  // Sessions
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

export const TherapyProvider = ({ children }: { children: React.ReactNode }) => {
  const [device, setDevice] = useState<Device | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const [tensActive, setTensActive] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [motorsActive, setMotorsActive] = useState(false);
  const [intensity, setIntensity] = useState(25);
  const [pulseMode, setPulseMode] = useState(0);

  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);

  // ── Session tracking refs (don't trigger re-renders) ──
  const sessionStart = useRef<Date | null>(null);
  const intensitySamples = useRef<number[]>([]);
  const sampleInterval = useRef<ReturnType<typeof setInterval> | null>(null);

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

  // ── BLE ──
  const sendCommand = async (cmd: string) => {
    if (device && isConnected && manager) {
      try {
        await manager.writeCharacteristicWithoutResponseForDevice(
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
    // Sample intensity every 2 seconds while therapy runs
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
    if (durationSecs < 3) return; // Ignore accidental taps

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
      // First start → begin session
      startRecording();
      setSessionActive(true);
    }
    setTensActive(active);
    sendCommand(`T${active ? '1' : '0'}`);
  };

  const endSession = () => {
    // Stop TENS
    setTensActive(false);
    sendCommand('T0');
    // Record the session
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

  // ── BLE scanning ──
  const scanAndConnect = () => {
    if (!manager) { console.warn('BLE Mock: no native module.'); return; }
    setIsScanning(true);
    manager.startDeviceScan(null, null, (error, scannedDevice) => {
      if (error) { console.warn(error); setIsScanning(false); return; }
      if (scannedDevice?.name === 'TENS_ESP32') {
        manager!.stopDeviceScan();
        setIsScanning(false);
        connectToDevice(scannedDevice);
      }
    });
    setTimeout(() => { manager?.stopDeviceScan(); setIsScanning(false); }, 10000);
  };

  const connectToDevice = async (d: Device) => {
    try {
      const c = await d.connect();
      setDevice(c);
      await c.discoverAllServicesAndCharacteristics();
      setIsConnected(true);
      manager?.onDeviceDisconnected(d.id, () => { setIsConnected(false); setDevice(null); });
    } catch (e) {
      console.log('FAILED TO CONNECT', e);
    }
  };

  const disconnectDevice = async () => {
    if (device && manager) {
      await manager.cancelDeviceConnection(device.id);
      setIsConnected(false);
      setDevice(null);
    }
  };

  return (
    <TherapyContext.Provider value={{
      device, isConnected, isScanning, scanAndConnect, disconnectDevice,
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
