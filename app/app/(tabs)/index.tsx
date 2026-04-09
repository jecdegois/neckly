import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { useTherapy } from '@/context/TherapyContext';
import { useHaptic } from '@/hooks/useHaptic';
import { useColors } from '@/hooks/useColors';

const GAUGE_SIZE = 240;
const SVG_R = 42;
const SVG_CIRC = 2 * Math.PI * SVG_R;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const haptic = useHaptic();
  const c = useColors();
  const {
    isConnected, tensActive, sessionActive, intensity,
    setIntensityLevel, toggleTens, endSession, settings,
    pulseMode, setPulseModeLevel,
  } = useTherapy();

  const [secondsLeft, setSecondsLeft] = useState(settings.autoStopTimer * 60);

  useEffect(() => {
    if (sessionActive && !tensActive) return;
  }, [sessionActive]);

  useEffect(() => {
    let interval: number;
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

  // Dynamic styles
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
    body: {
      flex: 1, alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: 24, paddingBottom: 16,
    },
    timerBlock: { alignItems: 'center', marginBottom: 16 },
    timerLabel: { fontSize: 12, fontWeight: '500', color: c.textMuted, letterSpacing: 2 },
    timerValue: { fontSize: 32, fontWeight: '800', color: c.textPrimary, marginTop: 4 },
    gaugeContainer: {
      width: GAUGE_SIZE, height: GAUGE_SIZE,
      alignItems: 'center', justifyContent: 'center', marginBottom: 24,
    },
    gaugeInner: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
    gaugePercent: { fontSize: 56, fontWeight: '800', color: c.primary },
    gaugePctSign: { fontSize: 28, opacity: 0.6 },
    gaugeLabel: { fontSize: 14, fontWeight: '500', color: c.textMuted, marginTop: 4 },
    controlRow: { flexDirection: 'row', width: '100%', gap: 16, marginBottom: 16 },
    btnMinus: {
      flex: 1, height: 72, borderRadius: 16,
      backgroundColor: c.elevated, alignItems: 'center', justifyContent: 'center',
    },
    btnPlus: {
      flex: 1, height: 72, borderRadius: 16,
      backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center',
    },
    modesRow: { flexDirection: 'row', width: '100%', gap: 10, marginBottom: 20 },
    modeBtn: {
      flex: 1, paddingVertical: 10, borderRadius: 10,
      alignItems: 'center', backgroundColor: c.elevated,
    },
    modeBtnActive: { backgroundColor: c.primary },
    modeBtnText: { fontSize: 12, fontWeight: '700', color: c.textMuted },
    modeBtnTextActive: { color: '#fff' },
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

      <View style={ds.body}>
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

        <Pressable
          onPress={() => { haptic.medium(); toggleTens(!tensActive); }}
          style={[ds.actionBtn, tensActive ? ds.actionBtnPause : ds.actionBtnStart]}
        >
          <MaterialIcons
            name={tensActive ? 'pause-circle-filled' : 'play-circle-filled'}
            size={24} color={tensActive ? c.warning : c.success}
          />
          <Text style={[ds.actionBtnText, { color: tensActive ? c.warning : c.success }]}>
            {tensActive ? 'PAUSAR TERAPIA' : 'INICIAR TERAPIA'}
          </Text>
        </Pressable>

        {sessionActive && (
          <Pressable
            onPress={() => { haptic.warning(); endSession(); }}
            style={[ds.actionBtn, ds.actionBtnStop, { marginTop: 12 }]}
          >
            <MaterialIcons name="stop-circle" size={24} color={c.danger} />
            <Text style={[ds.actionBtnText, { color: c.danger }]}>TERMINAR SESIÓN</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
