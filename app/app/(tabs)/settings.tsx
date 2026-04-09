import React, { useState, useMemo } from 'react';
import {
  View, Text, Switch, Pressable, ScrollView, StyleSheet,
  Modal, TextInput, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTherapy } from '@/context/TherapyContext';
import { useHaptic } from '@/hooks/useHaptic';
import { useColors } from '@/hooks/useColors';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const c = useColors();
  const haptic = useHaptic();
  const {
    isConnected, isScanning, scanAndConnect, disconnectDevice,
    settings, updateSettings, bleError,
  } = useTherapy();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalValue, setModalValue] = useState('');
  const [modalField, setModalField] = useState<'autoStopTimer' | 'maxIntensityLimit'>('autoStopTimer');

  const openEditor = (field: 'autoStopTimer' | 'maxIntensityLimit') => {
    setModalField(field);
    setModalTitle(field === 'autoStopTimer' ? 'Temporizador de parada (minutos)' : 'Límite de intensidad (1-100%)');
    setModalValue(String(field === 'autoStopTimer' ? settings.autoStopTimer : settings.maxIntensityLimit));
    setModalVisible(true);
  };

  const saveModal = () => {
    const val = parseInt(modalValue, 10);
    if (isNaN(val) || val <= 0) { setModalVisible(false); return; }
    if (modalField === 'autoStopTimer') updateSettings({ autoStopTimer: val });
    else updateSettings({ maxIntensityLimit: Math.min(val, 100) });
    setModalVisible(false);
  };

  const ds = useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    header: { paddingHorizontal: 24, paddingVertical: 14 },
    headerTitle: { fontSize: 22, fontWeight: '800', color: c.textPrimary },
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: 24 },
    sectionTitle: {
      fontSize: 12, fontWeight: '600', color: c.textMuted,
      letterSpacing: 1.5, marginBottom: 12, marginTop: 24,
    },
    card: {
      backgroundColor: c.card, borderRadius: 16,
      borderWidth: 1, borderColor: c.cardBorder, overflow: 'hidden',
    },
    divider: { height: 1, backgroundColor: c.cardBorder, marginVertical: 16, marginHorizontal: 20 },
    rowDivider: { height: 1, backgroundColor: c.cardBorder, marginHorizontal: 16 },
    deviceRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20 },
    btIconWrap: {
      width: 48, height: 48, borderRadius: 24,
      backgroundColor: c.primaryFaded, alignItems: 'center', justifyContent: 'center',
    },
    deviceName: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusText: { fontSize: 12, fontWeight: '500' },
    bleErrorText: { fontSize: 11, color: '#ef4444', paddingHorizontal: 20, paddingBottom: 12 },
    btActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingBottom: 20 },
    btBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
    btBtnSecondary: { backgroundColor: c.elevated },
    btBtnPrimary: { backgroundColor: c.primary },
    btBtnDisabled: { opacity: 0.4 },
    btBtnSecondaryText: { fontSize: 14, fontWeight: '600', color: c.textSecondary },
    btBtnPrimaryText: { fontSize: 14, fontWeight: '600', color: '#fff' },
    settingRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
    settingIconWrap: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: c.elevated, alignItems: 'center', justifyContent: 'center', marginRight: 12,
    },
    settingInfo: { flex: 1 },
    settingLabel: { fontSize: 14, fontWeight: '500', color: c.textSecondary },
    settingDesc: { fontSize: 12, color: c.textMuted, marginTop: 2 },
    modalOverlay: {
      flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center', alignItems: 'center', padding: 32,
    },
    modalCard: {
      width: '100%', backgroundColor: c.card,
      borderRadius: 20, padding: 24, borderWidth: 1, borderColor: c.cardBorder,
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: c.textPrimary, marginBottom: 16 },
    modalInput: {
      backgroundColor: c.elevated, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
      fontSize: 18, fontWeight: '600', color: c.textPrimary, borderWidth: 1, borderColor: c.cardBorder,
    },
    modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
    modalBtnCancel: {
      flex: 1, paddingVertical: 14, borderRadius: 12,
      backgroundColor: c.elevated, alignItems: 'center',
    },
    modalBtnSave: {
      flex: 1, paddingVertical: 14, borderRadius: 12,
      backgroundColor: c.primary, alignItems: 'center',
    },
    modalBtnCancelText: { fontSize: 15, fontWeight: '600', color: c.textMuted },
    modalBtnSaveText: { fontSize: 15, fontWeight: '700', color: '#fff' },
    aboutCard: {
      alignItems: 'center', paddingVertical: 28, paddingHorizontal: 24,
      backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.cardBorder,
    },
    aboutLogo: { width: 160, height: 64 },
    aboutText: { fontSize: 12, color: c.textDim, marginTop: 12, textAlign: 'center', lineHeight: 18 },
    aboutVersion: { fontSize: 11, color: c.textDim, marginTop: 4 },
  }), [c]);

  return (
    <View style={[ds.container, { paddingTop: insets.top }]}>
      <View style={ds.header}>
        <Text style={ds.headerTitle}>Ajustes</Text>
      </View>

      <ScrollView style={ds.scroll} contentContainerStyle={ds.scrollContent}>
        <Text style={ds.sectionTitle}>CONECTIVIDAD</Text>
        <View style={ds.card}>
          <View style={ds.deviceRow}>
            <View style={ds.btIconWrap}>
              <MaterialIcons name="bluetooth" size={24} color={c.primary} />
            </View>
            <View style={{ marginLeft: 16 }}>
              <Text style={ds.deviceName}>Dispositivo TENS-01</Text>
              <View style={ds.statusRow}>
                <View style={[ds.statusDot, { backgroundColor: isConnected ? c.success : c.danger }]} />
                <Text style={[ds.statusText, { color: isConnected ? c.success : c.textMuted }]}>
                  {isConnected ? 'Conectado' : isScanning ? 'Buscando...' : 'Desconectado'}
                </Text>
              </View>
            </View>
          </View>
          <View style={ds.divider} />
          {bleError && <Text style={ds.bleErrorText}>{bleError}</Text>}
          <View style={ds.btActions}>
            <Pressable
              onPress={disconnectDevice} disabled={!isConnected}
              style={[ds.btBtn, ds.btBtnSecondary, !isConnected && ds.btBtnDisabled]}
            >
              <Text style={ds.btBtnSecondaryText}>Desconectar</Text>
            </Pressable>
            <Pressable
              onPress={scanAndConnect} disabled={isConnected || isScanning}
              style={[ds.btBtn, ds.btBtnPrimary, (isConnected || isScanning) && ds.btBtnDisabled]}
            >
              <Text style={ds.btBtnPrimaryText}>
                {isScanning ? 'Buscando...' : 'Buscar dispositivos'}
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={ds.sectionTitle}>SESIÓN POR DEFECTO</Text>
        <View style={ds.card}>
          <Pressable style={ds.settingRow} onPress={() => openEditor('autoStopTimer')}>
            <View style={ds.settingIconWrap}>
              <MaterialIcons name="timer" size={20} color={c.textMuted} />
            </View>
            <View style={ds.settingInfo}>
              <Text style={ds.settingLabel}>Temporizador de parada</Text>
              <Text style={ds.settingDesc}>Predeterminado: {settings.autoStopTimer} min</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={c.textDim} />
          </Pressable>
          <View style={ds.rowDivider} />
          <Pressable style={ds.settingRow} onPress={() => openEditor('maxIntensityLimit')}>
            <View style={ds.settingIconWrap}>
              <MaterialIcons name="bolt" size={20} color={c.textMuted} />
            </View>
            <View style={ds.settingInfo}>
              <Text style={ds.settingLabel}>Límite de intensidad</Text>
              <Text style={ds.settingDesc}>Limitado a {settings.maxIntensityLimit}%</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={c.textDim} />
          </Pressable>
        </View>

        <Text style={ds.sectionTitle}>PREFERENCIAS</Text>
        <View style={ds.card}>
          <View style={ds.settingRow}>
            <View style={ds.settingIconWrap}>
              <MaterialIcons name="vibration" size={20} color={c.textMuted} />
            </View>
            <Text style={[ds.settingLabel, { flex: 1 }]}>Vibración háptica</Text>
            <Switch
              value={settings.hapticFeedback}
              onValueChange={(val) => { haptic.light(); updateSettings({ hapticFeedback: val }); }}
              trackColor={{ false: c.trackOff, true: c.primary }}
              thumbColor="#fff"
            />
          </View>
          <View style={ds.rowDivider} />
          <View style={ds.settingRow}>
            <View style={ds.settingIconWrap}>
              <MaterialIcons name="dark-mode" size={20} color={c.textMuted} />
            </View>
            <Text style={[ds.settingLabel, { flex: 1 }]}>Modo oscuro</Text>
            <Switch
              value={settings.darkMode}
              onValueChange={(val) => { haptic.light(); updateSettings({ darkMode: val }); }}
              trackColor={{ false: c.trackOff, true: c.primary }}
              thumbColor="#fff"
            />
          </View>
        </View>

        <Text style={ds.sectionTitle}>ACERCA DE</Text>
        <View style={ds.aboutCard}>
          <Image
            source={require('@/assets/images/logo_biomedica.jpeg')}
            style={ds.aboutLogo}
            resizeMode="contain"
          />
          <Text style={ds.aboutText}>Desarrollado por Luis Damiani y Emmarys Sánchez{'\n'}Facultad de Ingeniería Biomédica</Text>
          <Text style={ds.aboutVersion}>Neckly v1.0.0</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="fade">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={ds.modalOverlay}
        >
          <View style={ds.modalCard}>
            <Text style={ds.modalTitle}>{modalTitle}</Text>
            <TextInput
              style={ds.modalInput}
              value={modalValue} onChangeText={setModalValue}
              keyboardType="numeric" autoFocus selectTextOnFocus
              placeholderTextColor={c.textDim}
            />
            <View style={ds.modalActions}>
              <Pressable style={ds.modalBtnCancel} onPress={() => setModalVisible(false)}>
                <Text style={ds.modalBtnCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable style={ds.modalBtnSave} onPress={saveModal}>
                <Text style={ds.modalBtnSaveText}>Guardar</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
