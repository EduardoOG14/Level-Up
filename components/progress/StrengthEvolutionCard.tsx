import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { ALIAS_MAP, EXERCISES_BY_ID } from '../../constants/exercises';
import { useLogbookStore } from '../../stores/logbookStore';
import {
  buildGlobalSessionVolumeSeries,
  summarizeAllExercises,
} from '../../services/strengthMath';
import { Haptics } from '../../services/haptics';
import { PlateWarmupModal } from '../workout/PlateWarmupModal';

type MetricMode = 'volume' | 'oneRm' | 'maxWeight';

interface ChartPoint {
  date: string;
  dateShort: string;
  value: number;
  unit: string;
  isPR: boolean;
  subtitleLine: string;
}

interface StrengthEvolutionCardProps {
  uid: string;
}

export function StrengthEvolutionCard({ uid }: StrengthEvolutionCardProps) {
  const { logsByExercise, isLoaded, initialize } = useLogbookStore();
  const [selectedScope, setSelectedScope] = useState<'global' | string>('global');
  const [metricMode, setMetricMode] = useState<MetricMode>('oneRm');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);

  useEffect(() => {
    if (uid && !isLoaded) {
      initialize(uid);
    }
  }, [uid, isLoaded, initialize]);

  const resolveExerciseName = (exerciseId: string): string => {
    const direct = EXERCISES_BY_ID.get(exerciseId);
    if (direct) return direct.name;
    const aliasTarget = ALIAS_MAP[exerciseId.toLowerCase()];
    if (aliasTarget && EXERCISES_BY_ID.has(aliasTarget)) {
      return EXERCISES_BY_ID.get(aliasTarget)!.name;
    }
    return exerciseId.replace(/_/g, ' ');
  };

  const exerciseSummaries = useMemo(
    () => summarizeAllExercises(logsByExercise, resolveExerciseName),
    [logsByExercise]
  );

  const globalSeries = useMemo(
    () => buildGlobalSessionVolumeSeries(logsByExercise),
    [logsByExercise]
  );

  // Si hay ejercicios y la vista global está seleccionada pero se cambia de modo, mantén sincronización limpia
  const activeSummary = useMemo(() => {
    if (selectedScope === 'global') return null;
    return exerciseSummaries.find((s) => s.exerciseId === selectedScope) || exerciseSummaries[0] || null;
  }, [selectedScope, exerciseSummaries]);

  useEffect(() => {
    if (selectedScope !== 'global' && !exerciseSummaries.some((s) => s.exerciseId === selectedScope)) {
      setSelectedScope(exerciseSummaries[0]?.exerciseId || 'global');
    }
  }, [exerciseSummaries, selectedScope]);

  const chartData = useMemo((): {
    points: ChartPoint[];
    maxValue: number;
    prValue: number;
    latestValue: number;
    deltaPercent: number | null;
    unit: string;
    calculatorSeedWeight: number;
    calculatorExerciseName?: string;
  } => {
    if (selectedScope === 'global') {
      const sliced = globalSeries.slice(-10);
      const hasAnyWeightedVolume = sliced.some((p) => p.totalVolumeKg > 0);
      const rawValues = sliced.map((p) => {
        if (metricMode === 'oneRm' && p.peak1RM > 0) return p.peak1RM;
        if (metricMode === 'maxWeight' && p.peak1RM > 0) return p.peak1RM;
        return hasAnyWeightedVolume ? p.totalVolumeKg : p.totalReps;
      });
      const maxVal = Math.max(0, ...rawValues);
      const unit =
        metricMode === 'volume'
          ? hasAnyWeightedVolume
            ? 'kg'
            : 'reps'
          : hasAnyWeightedVolume
          ? 'kg'
          : 'reps';

      const points: ChartPoint[] = sliced.map((p, idx) => {
        const val = rawValues[idx];
        return {
          date: p.date,
          dateShort: p.dateShort,
          value: val,
          unit,
          isPR: maxVal > 0 && val === maxVal,
          subtitleLine:
            p.totalVolumeKg > 0
              ? `${p.dateShort} • Vol: ${p.totalVolumeKg.toLocaleString()} kg • Pico 1RM: ${p.peak1RM} kg • ${p.exercisesCount} ej.`
              : `${p.dateShort} • ${p.totalReps} reps totales • ${p.exercisesCount} ejercicios`,
        };
      });

      const latestVal = points.length > 0 ? points[points.length - 1].value : 0;
      const prevVal = points.length >= 2 ? points[points.length - 2].value : 0;
      const deltaPercent =
        prevVal > 0 ? Math.round(((latestVal - prevVal) / prevVal) * 100) : null;

      return {
        points,
        maxValue: maxVal,
        prValue: maxVal,
        latestValue: latestVal,
        deltaPercent,
        unit,
        calculatorSeedWeight: exerciseSummaries[0]?.bestWeightKg || 60,
        calculatorExerciseName: exerciseSummaries[0]?.exerciseName,
      };
    }

    if (!activeSummary) {
      return {
        points: [],
        maxValue: 0,
        prValue: 0,
        latestValue: 0,
        deltaPercent: null,
        unit: 'kg',
        calculatorSeedWeight: 60,
      };
    }

    const sliced = activeSummary.series.slice(-10);
    const useRepsFallback = !activeSummary.hasWeightData;
    const rawValues = sliced.map((p) => {
      if (useRepsFallback) return p.totalReps;
      if (metricMode === 'oneRm') return p.estimated1RM;
      if (metricMode === 'maxWeight') return p.bestWeightKg;
      return p.totalVolumeKg;
    });

    const maxVal = Math.max(0, ...rawValues);
    const unit = useRepsFallback ? 'reps' : 'kg';

    const points: ChartPoint[] = sliced.map((p, idx) => {
      const val = rawValues[idx];
      return {
        date: p.date,
        dateShort: p.dateShort,
        value: val,
        unit,
        isPR: maxVal > 0 && val === maxVal,
        subtitleLine: useRepsFallback
          ? `${p.dateShort} • ${p.totalReps} reps (${p.setsCount} series)`
          : `${p.dateShort} • 1RM Est: ${p.estimated1RM} kg • Top: ${p.bestWeightKg} kg × ${p.bestRepsForMaxWeight} • Vol: ${p.totalVolumeKg.toLocaleString()} kg`,
      };
    });

    const latestVal = points.length > 0 ? points[points.length - 1].value : 0;
    const prevVal = points.length >= 2 ? points[points.length - 2].value : 0;
    const deltaPercent =
      prevVal > 0 ? Math.round(((latestVal - prevVal) / prevVal) * 100) : null;

    return {
      points,
      maxValue: maxVal,
      prValue: maxVal,
      latestValue: latestVal,
      deltaPercent,
      unit,
      calculatorSeedWeight: activeSummary.bestWeightKg || 60,
      calculatorExerciseName: activeSummary.exerciseName,
    };
  }, [selectedScope, globalSeries, activeSummary, metricMode, exerciseSummaries]);

  useEffect(() => {
    if (chartData.points.length > 0) {
      setSelectedIndex(chartData.points.length - 1);
    } else {
      setSelectedIndex(null);
    }
  }, [chartData.points.length, selectedScope, metricMode]);

  const activePoint =
    selectedIndex !== null && chartData.points[selectedIndex]
      ? chartData.points[selectedIndex]
      : chartData.points[chartData.points.length - 1] || null;

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={styles.iconBox}>
            <Ionicons name="trending-up" size={17} color={Colors.brand.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Evolución de Fuerza y Volumen</Text>
            <Text style={styles.cardSub}>Curva real desde tu Logbook de combate</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.calcBtn}
          onPress={() => {
            Haptics.light();
            setShowCalculator(true);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="calculator-outline" size={13} color={Colors.brand.primary} />
          <Text style={styles.calcBtnText}>Discos</Text>
        </TouchableOpacity>
      </View>

      {chartData.points.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="bar-chart-outline" size={28} color={Colors.brand.primary} />
          <Text style={styles.emptyTitle}>Sin registros de fuerza aún</Text>
          <Text style={styles.emptyDesc}>
            Anota tus kilos y repeticiones en el Logbook durante el descanso para visualizar tu progresión real de 1RM y volumen.
          </Text>
          <TouchableOpacity
            style={styles.emptyCalcBtn}
            onPress={() => {
              Haptics.light();
              setShowCalculator(true);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="barbell-outline" size={15} color={Colors.text.inverse} />
            <Text style={styles.emptyCalcBtnText}>Abrir Calculadora de Discos y 1RM</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Selector de Métrica */}
          <View style={styles.metricTabsRow}>
            {[
              { key: 'oneRm' as MetricMode, label: '1RM Est.' },
              { key: 'maxWeight' as MetricMode, label: 'Carga Máx.' },
              { key: 'volume' as MetricMode, label: 'Volumen' },
            ].map((tab) => {
              const active = metricMode === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.metricTab, active && styles.metricTabActive]}
                  onPress={() => {
                    Haptics.light();
                    setMetricMode(tab.key);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.metricTabText, active && styles.metricTabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Selector de Alcance: Global o por Ejercicio */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scopeScroll}
          >
            <TouchableOpacity
              style={[styles.scopeChip, selectedScope === 'global' && styles.scopeChipActive]}
              onPress={() => {
                Haptics.light();
                setSelectedScope('global');
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.scopeChipText,
                  selectedScope === 'global' && styles.scopeChipTextActive,
                ]}
              >
                Global ({globalSeries.length} días)
              </Text>
            </TouchableOpacity>

            {exerciseSummaries.map((ex) => {
              const isSelected = selectedScope === ex.exerciseId;
              return (
                <TouchableOpacity
                  key={ex.exerciseId}
                  style={[styles.scopeChip, isSelected && styles.scopeChipActive]}
                  onPress={() => {
                    Haptics.light();
                    setSelectedScope(ex.exerciseId);
                  }}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[styles.scopeChipText, isSelected && styles.scopeChipTextActive]}
                    numberOfLines={1}
                  >
                    {ex.exerciseName}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Resumen KPI */}
          <View style={styles.kpiRow}>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>RÉCORD (PR)</Text>
              <Text style={[styles.kpiValue, { color: '#F59E0B' }]}>
                {chartData.prValue.toLocaleString()} {chartData.unit}
              </Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>ÚLTIMA SESIÓN</Text>
              <Text style={styles.kpiValue}>
                {chartData.latestValue.toLocaleString()} {chartData.unit}
              </Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>TENDENCIA</Text>
              <Text
                style={[
                  styles.kpiValue,
                  {
                    color:
                      chartData.deltaPercent === null
                        ? Colors.text.muted
                        : chartData.deltaPercent >= 0
                        ? '#10B981'
                        : '#EF4444',
                  },
                ]}
              >
                {chartData.deltaPercent === null
                  ? 'Base'
                  : `${chartData.deltaPercent >= 0 ? '+' : ''}${chartData.deltaPercent}%`}
              </Text>
            </View>
          </View>

          {/* Lienzo de Gráfica Interactiva */}
          <View style={styles.chartStage}>
            {/* Guías horizontales */}
            <View style={styles.gridOverlay} pointerEvents="none">
              <View style={styles.gridLine}>
                <Text style={styles.gridLabel}>
                  {chartData.maxValue.toLocaleString()} {chartData.unit}
                </Text>
              </View>
              <View style={styles.gridLine}>
                <Text style={styles.gridLabel}>
                  {Math.round(chartData.maxValue / 2).toLocaleString()}
                </Text>
              </View>
              <View style={styles.gridLineBottom} />
            </View>

            {/* Columnas cronológicas */}
            <View style={styles.barsRow}>
              {chartData.points.map((pt, idx) => {
                const heightPct =
                  chartData.maxValue > 0
                    ? Math.max(12, Math.round((pt.value / chartData.maxValue) * 100))
                    : 14;
                const isSelected = selectedIndex === idx;
                const barColor = isSelected
                  ? Colors.brand.primary
                  : pt.isPR
                  ? '#F59E0B'
                  : '#8B5CF6';

                return (
                  <TouchableOpacity
                    key={`${pt.date}-${idx}`}
                    style={styles.barTouchable}
                    onPress={() => {
                      Haptics.light();
                      setSelectedIndex(idx);
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.barTrackArea}>
                      <View
                        style={[
                          styles.barColumn,
                          {
                            height: `${heightPct}%`,
                            backgroundColor: isSelected ? barColor : barColor + '88',
                            borderColor: barColor,
                          },
                        ]}
                      >
                        <View style={[styles.barCrownDot, { backgroundColor: barColor }]} />
                      </View>
                    </View>
                    <Text
                      style={[
                        styles.barDateLabel,
                        isSelected && styles.barDateLabelActive,
                      ]}
                      numberOfLines={1}
                    >
                      {pt.dateShort}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Detalle del punto seleccionado */}
          {activePoint && (
            <View style={styles.calloutStrip}>
              <Ionicons
                name={activePoint.isPR ? 'trophy' : 'pulse'}
                size={14}
                color={activePoint.isPR ? '#F59E0B' : Colors.brand.primary}
              />
              <Text style={styles.calloutText}>{activePoint.subtitleLine}</Text>
            </View>
          )}
        </>
      )}

      <PlateWarmupModal
        visible={showCalculator}
        onClose={() => setShowCalculator(false)}
        initialWeightKg={chartData.calculatorSeedWeight}
        initialReps={8}
        exerciseName={chartData.calculatorExerciseName}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: Colors.text.primary,
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
  cardSub: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.regular,
    marginTop: 1,
  },
  calcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
    minHeight: 34,
  },
  calcBtnText: {
    color: Colors.brand.primary,
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    gap: 8,
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  emptyDesc: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    lineHeight: 17,
  },
  emptyCalcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 42,
    marginTop: 4,
  },
  emptyCalcBtnText: {
    color: Colors.text.inverse,
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  metricTabsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  metricTab: {
    flex: 1,
    minHeight: 36,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricTabActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  metricTabText: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
  },
  metricTabTextActive: {
    color: Colors.text.inverse,
    fontFamily: Fonts.bold,
  },
  scopeScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  scopeChip: {
    maxWidth: 180,
    minHeight: 32,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
  },
  scopeChipActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderColor: Colors.brand.secondary,
  },
  scopeChipText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontFamily: Fonts.semibold,
  },
  scopeChipTextActive: {
    color: '#FFFFFF',
    fontFamily: Fonts.bold,
  },
  kpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  kpiBox: {
    flex: 1,
    alignItems: 'center',
  },
  kpiDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },
  kpiLabel: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  kpiValue: {
    color: Colors.text.primary,
    fontSize: 14,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  chartStage: {
    height: 162,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    paddingTop: 18,
    paddingBottom: 10,
    paddingHorizontal: 10,
    position: 'relative',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  gridOverlay: {
    position: 'absolute',
    top: 18,
    left: 10,
    right: 10,
    bottom: 28,
    justifyContent: 'space-between',
  },
  gridLine: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    borderStyle: 'dashed',
  },
  gridLineBottom: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  gridLabel: {
    color: Colors.text.muted,
    fontSize: 9,
    fontFamily: Fonts.medium,
    marginTop: -12,
    alignSelf: 'flex-end',
  },
  barsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  barTouchable: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barTrackArea: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 6,
  },
  barColumn: {
    width: '68%',
    maxWidth: 26,
    minWidth: 8,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  barCrownDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: -3,
  },
  barDateLabel: {
    color: Colors.text.muted,
    fontSize: 9,
    fontFamily: Fonts.medium,
  },
  barDateLabelActive: {
    color: Colors.brand.primary,
    fontFamily: Fonts.bold,
  },
  calloutStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  calloutText: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
  },
});
