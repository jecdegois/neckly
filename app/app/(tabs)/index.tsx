import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, StyleSheet, Image, Switch, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { useTherapy } from '@/context/TherapyContext';
import { useHaptic } from '@/hooks/useHaptic';
import { useColors } from '@/hooks/useColors';

const GAUGE_SIZE = 220;
const SVG_R = 42;
const SVG_CIRC = 2 * Math.PI * SVG_R;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const haptic = useHaptic();
  const c = useColors();
  const {
    isConnected, tensActive, sessionActive, motorsActive, intensity,
    setIntensityLevel, toggleTens, toggleMotors, endSession, settings,
    pulseMode, setPulseModeLevel,
  } = useTherapy();

  const [secondsLeft, setSecondsLeft] = useState(settings.autoStopTimer * 60);

  useEffect(() => {
    if (sessionActive && !tensActive) return;
  }, [sessionActive]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (tensActive && secondsLeft > 0) {
      interval = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    } else if (secondsLeft === 0 && tensActive) {
      endSession();
    }
    return () => clearInterval(interval);
  }, [tensActive, secondsLeft]);

  useEffect(() => {
    if (!sessionActive) setSecondsLeft(settings.autoStopTimer * 60);
  }, [sessionActive, settings.autoStopTimer]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeString = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const pct = Math.round((intensity / 255) * 100);
  const dashOffset = SVG_CIRC - (pct / 100) * SVG_CIRC;

  const modes = ['Cont', 'Látigo', 'Aguja', 'Hormiga'];

  const ds = useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 24, paddingVertical: 12,
    },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    headerText: { fontSize: 13, color: c.textMuted },
    headerLogo: { width: 80, height: 32 },
    scroll: { flex: 1 },
    scrollContent: { alignItems: 'center', paddingHorizontal: 24, paddingBottom: 24 },
    // Toggle card (TENS + Motors)
    toggleCard: {
      width: '100%', backgroundColor: c.card, borderRadius: 16,
      borderWidth: 1, borderColor: c.cardBorder, padding: 16, marginBottom: 16,
    },
    toggleRow: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingVertical: 4,
    },
    toggleLabel: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    toggleText: { fontSize: 14, fontWeight: '500', color: c.textSecondary },
    toggleDivider: { height: 1, backgroundColor: c.cardBorder, marginVertical: 12 },
    // Timer
    timerBlock: { alignItems: 'center', marginBottom: 12 },
    timerLabel: { fontSize: 12, fontWeight: '500', color: c.textMuted, letterSpacing: 2 },
    timerValue: { fontSize: 32, fontWeight: '800', color: c.textPrimary, marginTop: 4 },
    // Gauge
    gaugeContainer: {
      width: GAUGE_SIZE, height: GAUGE_SIZE,
      alignItems: 'center', justifyContent: 'center', marginBottom: 20,
    },
    gaugeInner: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
    gaugePercent: { fontSize: 52, fontWeight: '800', color: c.primary },
    gaugePctSign: { fontSize: 26, opacity: 0.6 },
    gaugeLabel: { fontSize: 14, fontWeight: '500', color: c.textMuted, marginTop: 4 },
    // Intensity controls
    controlRow: { flexDirection: 'row', width: '100%', gap: 16, marginBottom: 16 },
    btnMinus: {
      flex: 1, height: 64, borderRadius: 16,
      backgroundColor: c.elevated, alignItems: 'center', justifyContent: 'center',
    },
    btnPlus: {
      flex: 1, height: 64, borderRadius: 16,
      backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center',
    },
    // Pulse modes
    modesRow: { flexDirection: 'row', width: '100%', gap: 10, marginBottom: 16 },
    modeBtn: {
      flex: 1, paddingVertical: 10, borderRadius: 10,
      alignItems: 'center', backgroundColor: c.elevated,
    },
    modeBtnActive: { backgroundColor: c.primary },
    modeBtnText: { fontSize: 12, fontWeight: '700', color: c.textMuted },
    modeBtnTextActive: { color: '#fff' },
    // Session buttons
    actionBtn: {
      flexDirection: 'row', width: '100%', height: 56, borderRadius: 16,
      alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1,
    },
    actionBtnStart: { borderColor: c.successBorder, backgroundColor: c.successFaded },
    actionBtnPause: { borderColor: c.warningBorder, backgroundColor: c.warningFaded },
    actionBtnStop: { borderColor: c.dangerBorder, backgroundColor: c.dangerFaded },
    actionBtnText: { fontWeight: '700', fontSize: 15, letterSpacing: 1 },
  }), [c]);

  return (
    <View style={[ds.container, { paddingTop: insets.top }]}>
      <View style={ds.header}>
        <View style={ds.headerLeft}>
          <View style={[ds.dot, { backgroundColor: isConnected ? c.success : c.danger }]} />
          <Text style={ds.headerText}>
            {isConnected ? 'Conectado a TENS-01' : 'Desconectado'}
          </Text>
        </View>
        <Image
          source={require('@/assets/images/logo.jpeg')}
          style={ds.headerLogo}
          resizeMode="contain"
        />
      </View>

      <ScrollView style={ds.scroll} contentContainerStyle={ds.scrollContent}>
        {/* TENS + Motor toggles */}
        <View style={ds.toggleCard}>
          <View style={ds.toggleRow}>
            <View style={ds.toggleLabel}>
              <MaterialIcons name="bolt" size={20} color={tensActive ? c.primary : c.textMuted} />
              <Text style={ds.toggleText}>Estimulación (TENS)</Text>
            </View>
            <Switch
              value={tensActive}
              onValueChange={(val) => { haptic.medium(); toggleTens(val); }}
              trackColor={{ false: c.trackOff, true: c.primary }}
              thumbColor="#fff"
            />
          </View>
          <View style={ds.toggleDivider} />
          <View style={ds.toggleRow}>
            <View style={ds.toggleLabel}>
              <MaterialIcons name="vibration" size={20} color={motorsActive ? c.primary : c.textMuted} />
              <Text style={ds.toggleText}>Motores de Vibración</Text>
            </View>
            <Switch
              value={motorsActive}
              onValueChange={(val) => { haptic.medium(); toggleMotors(val); }}
              trackColor={{ false: c.trackOff, true: c.primary }}
              thumbColor="#fff"
            />
          </View>
        </View>

        <View style={ds.timerBlock}>
          <Text style={ds.timerLabel}>TIEMPO DE SESIÓN</Text>
          <Text style={ds.timerValue}>{timeString}</Text>
        </View>

        <View style={ds.gaugeContainer}>
          <Svg
            width={GAUGE_SIZE} height={GAUGE_SIZE}
            viewBox="0 0 100 100"
            style={{ transform: [{ rotate: '-90deg' }] }}
          >
            <Circle cx="50" cy="50" r={SVG_R} stroke={c.gaugeTrack} strokeWidth="6" fill="transparent" />
            <Circle
              cx="50" cy="50" r={SVG_R}
              stroke={c.primary} strokeWidth="6"
              strokeDasharray={SVG_CIRC} strokeDashoffset={dashOffset}
              strokeLinecap="round" fill="transparent"
            />
          </Svg>
          <View style={ds.gaugeInner}>
            <Text style={ds.gaugePercent}>
              {pct}<Text style={ds.gaugePctSign}>%</Text>
            </Text>
            <Text style={ds.gaugeLabel}>Intensidad</Text>
          </View>
        </View>

        <View style={ds.controlRow}>
          <Pressable style={ds.btnMinus} onPress={() => { haptic.light(); setIntensityLevel(intensity - 10); }}>
            <MaterialIcons name="remove" size={32} color={c.iconDefault} />
          </Pressable>
          <Pressable style={ds.btnPlus} onPress={() => { haptic.light(); setIntensityLevel(intensity + 10); }}>
            <MaterialIcons name="add" size={32} color="#fff" />
          </Pressable>
        </View>

        <View style={ds.modesRow}>
          {modes.map((m, i) => (
            <Pressable
              key={i}
              onPress={() => { haptic.light(); setPulseModeLevel(i); }}
              style={[ds.modeBtn, pulseMode === i && ds.modeBtnActive]}
            >
              <Text style={[ds.modeBtnText, pulseMode === i && ds.modeBtnTextActive]}>{m}</Text>
            </Pressable>
          ))}
        </View>

        {sessionActive && (
          <Pressable
            onPress={() => { haptic.warning(); endSession(); }}
            style={[ds.actionBtn, ds.actionBtnStop]}
          >
            <MaterialIcons name="stop-circle" size={24} color={c.danger} />
            <Text style={[ds.actionBtnText, { color: c.danger }]}>TERMINAR SESIÓN</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
