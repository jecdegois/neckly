import React, { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Pressable, Alert, Modal, Share
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTherapy, SessionRecord } from '@/context/TherapyContext';
import { useColors } from '@/hooks/useColors';

const MODE_LABELS = ['Continuo', 'Látigo', 'Aguja', 'Hormiga'];
const DAY_HEADERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

type SortOrder = 'newest' | 'oldest';
type DateFilter = { from: Date | null; to: Date | null };

function formatDuration(secs: number): string {
  if (secs < 60) return `${secs}s`;
  const m = Math.floor(secs / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm > 0 ? `${h}h ${rm}m` : `${h}h`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sessionDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today.getTime() - sessionDay.getTime()) / 86400000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

function getWeeklyData(sessions: SessionRecord[]) {
  const now = new Date();
  const dow = now.getDay();
  const mondayOff = dow === 0 ? 6 : dow - 1;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOff);
  monday.setHours(0, 0, 0, 0);
  const buckets = [0, 0, 0, 0, 0, 0, 0];
  let totalSecs = 0;
  for (const s of sessions) {
    const d = new Date(s.startedAt);
    if (d >= monday) {
      const idx = d.getDay() === 0 ? 6 : d.getDay() - 1;
      buckets[idx] += s.durationSecs;
      totalSecs += s.durationSecs;
    }
  }
  const maxB = Math.max(...buckets, 1);
  return { totalSecs, barHeights: buckets.map((b) => Math.round((b / maxB) * 100)) };
}

// ── Quick date range presets ──
const PRESETS = [
  { label: 'Hoy', days: 0 },
  { label: '7 días', days: 7 },
  { label: '30 días', days: 30 },
  { label: 'Todo', days: -1 },
];

function exportToCSV(sessions: SessionRecord[]): string {
  const header = 'ID,Fecha,Hora,Duración (s),Intensidad Prom (%),Intensidad Máx (%),Modo de Pulso';
  const rows = sessions.map((s) => {
    const d = new Date(s.startedAt);
    const fecha = d.toLocaleDateString('es-ES');
    const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const modo = MODE_LABELS[s.pulseMode] ?? 'Desconocido';
    return `${s.id},${fecha},${hora},${s.durationSecs},${s.avgIntensityPct},${s.maxIntensityPct},${modo}`;
  });
  return [header, ...rows].join('\n');
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const c = useColors();
  const { sessions, clearSessions } = useTherapy();

  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [dateFilter, setDateFilter] = useState<DateFilter>({ from: null, to: null });
  const [activePreset, setActivePreset] = useState<number>(3); // 'Todo' by default
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  // ── Apply filters ──
  const filteredSessions = useMemo(() => {
    let list = [...sessions];

    // Date range filter
    if (dateFilter.from || dateFilter.to) {
      list = list.filter((s) => {
        const d = new Date(s.startedAt);
        if (dateFilter.from && d < dateFilter.from) return false;
        if (dateFilter.to) {
          const toEnd = new Date(dateFilter.to);
          toEnd.setHours(23, 59, 59, 999);
          if (d > toEnd) return false;
        }
        return true;
      });
    }

    // Sort
    list.sort((a, b) => {
      const diff = new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });

    return list;
  }, [sessions, sortOrder, dateFilter]);

  const { totalSecs, barHeights } = useMemo(() => getWeeklyData(sessions), [sessions]);
  const hasSessions = sessions.length > 0;
  const hasFiltered = filteredSessions.length > 0;
  const isFiltered = dateFilter.from !== null || dateFilter.to !== null;

  const applyPreset = (idx: number) => {
    setActivePreset(idx);
    const days = PRESETS[idx].days;
    if (days === -1) {
      setDateFilter({ from: null, to: null });
    } else if (days === 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      setDateFilter({ from: today, to: new Date() });
    } else {
      const from = new Date();
      from.setDate(from.getDate() - days);
      from.setHours(0, 0, 0, 0);
      setDateFilter({ from, to: new Date() });
    }
    setFilterModalVisible(false);
  };

  const handleExportCSV = async () => {
    if (filteredSessions.length === 0) {
      Alert.alert('Sin datos', 'No hay sesiones para exportar.');
      return;
    }
    const csv = exportToCSV(filteredSessions);
    try {
      await Share.share({
        message: csv,
        title: 'Historial Neckly.csv',
      });
    } catch (e) {
      Alert.alert('Error', 'No se pudo compartir el archivo.');
    }
  };

  const ds = useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 24, paddingVertical: 14,
    },
    headerTitle: { fontSize: 22, fontWeight: '800', color: c.textPrimary },
    headerActions: { flexDirection: 'row', gap: 8 },
    iconBtn: {
      width: 40, height: 40, borderRadius: 20, backgroundColor: c.elevated,
      alignItems: 'center', justifyContent: 'center',
    },
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: 24 },
    summaryCard: {
      backgroundColor: c.card, borderRadius: 16, padding: 24,
      borderWidth: 1, borderColor: c.cardBorder, marginTop: 8,
    },
    summaryLabel: { fontSize: 11, fontWeight: '700', color: c.textMuted, letterSpacing: 2 },
    summaryValueRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 6 },
    summaryValue: { fontSize: 36, fontWeight: '800', color: c.textPrimary },
    summaryDesc: { fontSize: 14, color: c.textMuted, marginTop: 4 },
    barChart: { flexDirection: 'row', height: 64, gap: 8, marginTop: 24, alignItems: 'flex-end' },
    barCol: { flex: 1, justifyContent: 'flex-end' },
    bar: { borderTopLeftRadius: 3, borderTopRightRadius: 3, minHeight: 2 },
    daysRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingHorizontal: 2 },
    dayLabel: { fontSize: 10, fontWeight: '600', color: c.textDim, flex: 1, textAlign: 'center' },
    // Filter bar
    filterBar: { flexDirection: 'row', gap: 8, marginTop: 20, marginBottom: 4 },
    filterChip: {
      paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
      backgroundColor: c.elevated, borderWidth: 1, borderColor: c.cardBorder,
    },
    filterChipActive: { backgroundColor: c.primary, borderColor: c.primary },
    filterChipText: { fontSize: 12, fontWeight: '600', color: c.textMuted },
    filterChipTextActive: { color: '#fff' },
    // Sort row
    sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 8 },
    listTitle: { fontSize: 14, fontWeight: '600', color: c.textSecondary },
    sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    sortBtnText: { fontSize: 12, fontWeight: '600', color: c.primary },
    sessionCard: {
      flexDirection: 'row', alignItems: 'center', backgroundColor: c.card,
      borderRadius: 14, borderWidth: 1, borderColor: c.cardBorder, padding: 16, marginBottom: 12, gap: 12,
    },
    dateCol: { minWidth: 56 },
    dateText: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
    timeText: { fontSize: 11, color: c.textDim, marginTop: 2 },
    vertDivider: { width: 1, height: 32, backgroundColor: c.cardBorder },
    infoCol: { flex: 1, gap: 6 },
    infoTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    areaText: { fontSize: 14, fontWeight: '500', color: c.textSecondary },
    durationBadge: { backgroundColor: c.primaryFaded, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
    durationText: { fontSize: 11, fontWeight: '700', color: c.primary },
    infoBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
    intensityRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    intensityText: { fontSize: 12, color: c.textMuted },
    emptyState: { alignItems: 'center', marginTop: 60, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: c.textMuted, marginTop: 16 },
    emptyDesc: { fontSize: 14, color: c.textDim, textAlign: 'center', marginTop: 8, lineHeight: 20 },
    // Modal
    modalOverlay: {
      flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'flex-end',
    },
    modalCard: {
      backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24,
      padding: 24, borderWidth: 1, borderColor: c.cardBorder,
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: c.textPrimary, marginBottom: 20 },
    modalPresetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
    modalPresetBtn: {
      paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12,
      backgroundColor: c.elevated, borderWidth: 1, borderColor: c.cardBorder,
    },
    modalPresetBtnActive: { backgroundColor: c.primary, borderColor: c.primary },
    modalPresetText: { fontSize: 14, fontWeight: '600', color: c.textSecondary },
    modalPresetTextActive: { color: '#fff' },
    modalCloseBtn: {
      paddingVertical: 14, borderRadius: 12, backgroundColor: c.elevated,
      alignItems: 'center',
    },
    modalCloseBtnText: { fontSize: 15, fontWeight: '600', color: c.textMuted },
    filterBadge: {
      position: 'absolute', top: -2, right: -2,
      width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary,
    },
  }), [c]);

  return (
    <View style={[ds.container, { paddingTop: insets.top }]}>
      <View style={ds.header}>
        <Text style={ds.headerTitle}>Historial de Sesiones</Text>
        <View style={ds.headerActions}>
          {hasSessions && (
            <Pressable style={ds.iconBtn} onPress={handleExportCSV}>
              <MaterialIcons name="ios-share" size={20} color={c.primary} />
            </Pressable>
          )}
          <Pressable style={ds.iconBtn} onPress={() => setFilterModalVisible(true)}>
            <MaterialIcons name="calendar-today" size={18} color={isFiltered ? c.primary : c.textMuted} />
            {isFiltered && <View style={ds.filterBadge} />}
          </Pressable>
          {hasSessions && (
            <Pressable
              style={ds.iconBtn}
              onPress={() =>
                Alert.alert('Borrar historial', '¿Eliminar todas las sesiones?', [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Borrar', style: 'destructive', onPress: clearSessions },
                ])
              }
            >
              <MaterialIcons name="delete-outline" size={20} color={c.danger} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView style={ds.scroll} contentContainerStyle={ds.scrollContent}>
        <View style={ds.summaryCard}>
          <Text style={ds.summaryLabel}>ESTA SEMANA</Text>
          <View style={ds.summaryValueRow}>
            <Text style={ds.summaryValue}>{totalSecs > 0 ? formatDuration(totalSecs) : '0 min'}</Text>
          </View>
          <Text style={ds.summaryDesc}>Tiempo total de terapia</Text>
          <View style={ds.barChart}>
            {barHeights.map((h, i) => (
              <View key={i} style={ds.barCol}>
                <View style={[ds.bar, { height: `${Math.max(h, 2)}%`, backgroundColor: h > 0 ? c.primary : c.elevated }]} />
              </View>
            ))}
          </View>
          <View style={ds.daysRow}>
            {DAY_HEADERS.map((d, i) => <Text key={i} style={ds.dayLabel}>{d}</Text>)}
          </View>
        </View>

        {/* Quick filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ds.filterBar}>
          {PRESETS.map((p, i) => (
            <Pressable
              key={i}
              style={[ds.filterChip, activePreset === i && ds.filterChipActive]}
              onPress={() => applyPreset(i)}
            >
              <Text style={[ds.filterChipText, activePreset === i && ds.filterChipTextActive]}>
                {p.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {hasSessions ? (
          <>
            <View style={ds.sortRow}>
              <Text style={ds.listTitle}>
                {filteredSessions.length} sesión{filteredSessions.length !== 1 ? 'es' : ''}
              </Text>
              <Pressable
                style={ds.sortBtn}
                onPress={() => setSortOrder((o) => (o === 'newest' ? 'oldest' : 'newest'))}
              >
                <MaterialIcons
                  name={sortOrder === 'newest' ? 'arrow-downward' : 'arrow-upward'}
                  size={14} color={c.primary}
                />
                <Text style={ds.sortBtnText}>
                  {sortOrder === 'newest' ? 'Más recientes' : 'Más antiguas'}
                </Text>
              </Pressable>
            </View>

            {hasFiltered ? filteredSessions.map((s) => (
              <View key={s.id} style={ds.sessionCard}>
                <View style={ds.dateCol}>
                  <Text style={ds.dateText}>{formatDate(s.startedAt)}</Text>
                  <Text style={ds.timeText}>{formatTime(s.startedAt)}</Text>
                </View>
                <View style={ds.vertDivider} />
                <View style={ds.infoCol}>
                  <View style={ds.infoTopRow}>
                    <Text style={ds.areaText}>{MODE_LABELS[s.pulseMode] ?? 'Terapia'}</Text>
                    <View style={ds.durationBadge}>
                      <Text style={ds.durationText}>{formatDuration(s.durationSecs)}</Text>
                    </View>
                  </View>
                  <View style={ds.infoBottomRow}>
                    <View style={ds.intensityRow}>
                      <MaterialIcons name="bolt" size={16} color={c.textDim} />
                      <Text style={ds.intensityText}>Prom. {s.avgIntensityPct}%</Text>
                    </View>
                    <View style={ds.intensityRow}>
                      <MaterialIcons name="trending-up" size={14} color={c.textDim} />
                      <Text style={ds.intensityText}>Máx. {s.maxIntensityPct}%</Text>
                    </View>
                  </View>
                </View>
              </View>
            )) : (
              <View style={ds.emptyState}>
                <MaterialIcons name="search-off" size={48} color={c.elevated} />
                <Text style={ds.emptyTitle}>Sin resultados</Text>
                <Text style={ds.emptyDesc}>No hay sesiones en el rango seleccionado.</Text>
              </View>
            )}
          </>
        ) : (
          <View style={ds.emptyState}>
            <MaterialIcons name="history" size={48} color={c.elevated} />
            <Text style={ds.emptyTitle}>Sin sesiones aún</Text>
            <Text style={ds.emptyDesc}>
              Cuando inicies y detengas una terapia, se registrará aquí automáticamente.
            </Text>
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Date filter modal */}
      <Modal visible={filterModalVisible} transparent animationType="slide">
        <Pressable style={ds.modalOverlay} onPress={() => setFilterModalVisible(false)}>
          <Pressable style={ds.modalCard} onPress={() => {}}>
            <Text style={ds.modalTitle}>Filtrar por período</Text>
            <View style={ds.modalPresetRow}>
              {PRESETS.map((p, i) => (
                <Pressable
                  key={i}
                  style={[ds.modalPresetBtn, activePreset === i && ds.modalPresetBtnActive]}
                  onPress={() => applyPreset(i)}
                >
                  <Text style={[ds.modalPresetText, activePreset === i && ds.modalPresetTextActive]}>
                    {p.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={ds.modalCloseBtn} onPress={() => setFilterModalVisible(false)}>
              <Text style={ds.modalCloseBtnText}>Cerrar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
