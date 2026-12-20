import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import {
  PLATE_VISUALS,
  calculateBarbellPlates,
  calculateEpley1RM,
  calculateWarmupRamp,
  getTrainingZonesFrom1RM,
} from '../../services/strengthMath';
import { Haptics } from '../../services/haptics';

interface PlateWarmupModalProps {
  visible: boolean;
  onClose: () => void;
  initialWeightKg?: number;
  initialReps?: number;
  exerciseName?: string;
  onApplyWeight?: (weightKg: number) => void;
}

const BAR_OPTIONS = [
  { label: 'Barra 20 kg', kg: 20 },
  { label: 'Barra 15 kg', kg: 15 },
  { label: 'Sin barra', kg: 0 },
];

const QUICK_WEIGHTS = [20, 40, 60, 80, 100];

export function PlateWarmupModal({
  visible,
  onClose,
  initialWeightKg = 60,
  initialReps = 8,
  exerciseName,
  onApplyWeight,
}: PlateWarmupModalProps) {
  const insets = useSafeAreaInsets();
  const [weightInput, setWeightInput] = useState<string>('60');
  const [repsCount, setRepsCount] = useState<number>(8);
  const [barKg, setBarKg] = useState<number>(20);

  useEffect(() => {
    if (visible) {
      const startWeight = initialWeightKg > 0 ? initialWeightKg : 60;
      setWeightInput(String(startWeight));
      setRepsCount(initialReps > 0 ? Math.min(30, initialReps) : 8);
    }
  }, [visible, initialWeightKg, initialReps]);

  const targetWeight = useMemo(() => {
    const parsed = parseFloat(weightInput.replace(',', '.'));
    return Number.isFinite(parsed) ? Math.max(0, Math.min(500, parsed)) : 0;
  }, [weightInput]);

  const plateResult = useMemo(
    () => calculateBarbellPlates(targetWeight, barKg),
    [targetWeight, barKg]
  );

  const warmupSets = useMemo(
    () => calculateWarmupRamp(targetWeight, barKg),
    [targetWeight, barKg]
  );

  const estimated1RM = useMemo(
    () => calculateEpley1RM(targetWeight, repsCount),
    [targetWeight, repsCount]
  );

  const trainingZones = useMemo(
    () => getTrainingZonesFrom1RM(estimated1RM),
    [estimated1RM]
  );

  if (!visible) return null;

  const adjustWeight = (delta: number) => {
    Haptics.light();
    const next = Math.max(0, Math.min(500, Number((targetWeight + delta).toFixed(1))));
    setWeightInput(String(next));
  };

  const handleApply = () => {
    if (!onApplyWeight) return;
    Haptics.medium();
    onApplyWeight(targetWeight);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={[styles.sheet, { paddingBottom: Math.max(Spacing.md, insets.bottom + 4) }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={styles.badgeRow}>
                <Ionicons name="barbell-outline" size={14} color={Colors.brand.primary} />
                <Text style={styles.badgeText}>CALCULADORA TÁCTICA DE CARGAS</Text>
              </View>
              <Text style={styles.title} numberOfLines={1}>
                {exerciseName ? exerciseName : 'Discos, Calentamiento y 1RM'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.75}
            >
              <Ionicons name="close" size={20} color={Colors.text.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {/* 1. Controles de Carga y Reps */}
            <View style={styles.controlsCard}>
              <View style={styles.controlsRow}>
                <View style={styles.controlCol}>
                  <Text style={styles.controlLabel}>CARGA OBJETIVO (KG)</Text>
                  <View style={styles.stepperBox}>
                    <TouchableOpacity onPress={() => adjustWeight(-2.5)} style={styles.stepBtn} activeOpacity={0.7}>
                      <Text style={styles.stepBtnText}>-2.5</Text>
                    </TouchableOpacity>
                    <TextInput
                      style={styles.weightInput}
                      keyboardType="decimal-pad"
                      value={weightInput}
                      onChangeText={setWeightInput}
                      selectTextOnFocus
                      maxLength={6}
                    />
                    <TouchableOpacity onPress={() => adjustWeight(2.5)} style={styles.stepBtn} activeOpacity={0.7}>
                      <Text style={styles.stepBtnText}>+2.5</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.controlCol, { maxWidth: 124 }]}>
                  <Text style={styles.controlLabel}>REPS (1RM)</Text>
                  <View style={styles.stepperBox}>
                    <TouchableOpacity
                      onPress={() => {
                        Haptics.light();
                        setRepsCount((r) => Math.max(1, r - 1));
                      }}
                      style={styles.stepBtnSmall}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.stepBtnText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.repsText}>{repsCount}</Text>
                    <TouchableOpacity
                      onPress={() => {
                        Haptics.light();
                        setRepsCount((r) => Math.min(30, r + 1));
                      }}
                      style={styles.stepBtnSmall}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.stepBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Presets rápidos de peso */}
              <View style={styles.quickRow}>
                {QUICK_WEIGHTS.map((qw) => (
                  <TouchableOpacity
                    key={qw}
                    style={[styles.quickChip, targetWeight === qw && styles.quickChipActive]}
                    onPress={() => {
                      Haptics.light();
                      setWeightInput(String(qw));
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.quickChipText, targetWeight === qw && styles.quickChipTextActive]}>
                      {qw} kg
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Selector de Barra */}
              <View style={styles.barSelectorRow}>
                {BAR_OPTIONS.map((opt) => {
                  const active = barKg === opt.kg;
                  return (
                    <TouchableOpacity
                      key={opt.kg}
                      style={[styles.barChip, active && styles.barChipActive]}
                      onPress={() => {
                        Haptics.light();
                        setBarKg(opt.kg);
                      }}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.barChipText, active && styles.barChipTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 2. Visualizador Gráfico de Barra Olímpica */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {barKg > 0 ? 'Discos por cada lado de barra' : 'Carga unilateral / por lado'}
                </Text>
                <Text style={styles.achievableTag}>
                  Total: {plateResult.achievableTotalKg} kg
                </Text>
              </View>

              {plateResult.isBarOnly ? (
                <View style={styles.barOnlyBox}>
                  <Ionicons name="remove-outline" size={20} color={Colors.brand.primary} />
                  <Text style={styles.barOnlyText}>
                    {barKg > 0
                      ? `Solo barra (${barKg} kg). Sube de ${barKg} kg para calcular discos.`
                      : 'Ingresa un peso mayor a 0 kg para desglosar discos.'}
                  </Text>
                </View>
              ) : (
                <>
                  {/* Dibujo de manga de barra con discos proporcionales */}
                  <View style={styles.barbellVisualContainer}>
                    <View style={styles.shaftLeft} />
                    <View style={styles.collarBlock} />
                    <View style={styles.platesStack}>
                      {plateResult.perSide.map((p, idx) => {
                        const meta = PLATE_VISUALS[p] || PLATE_VISUALS[2.5];
                        const h = Math.round(74 * meta.heightRatio);
                        return (
                          <View
                            key={`${p}-${idx}`}
                            style={[
                              styles.plateSlice,
                              {
                                height: h,
                                width: Math.max(16, meta.thicknessPx + 4),
                                backgroundColor: meta.color,
                              },
                            ]}
                          >
                            <Text style={[styles.plateSliceText, { color: meta.textColor }]}>
                              {p}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                    <View style={styles.sleeveTip} />
                  </View>

                  {/* Chips de lectura inmediata */}
                  <View style={styles.plateChipsWrap}>
                    {plateResult.perSide.map((p, idx) => {
                      const meta = PLATE_VISUALS[p] || PLATE_VISUALS[2.5];
                      return (
                        <View
                          key={`chip-${p}-${idx}`}
                          style={[styles.plateChip, { borderColor: meta.color }]}
                        >
                          <View style={[styles.plateDot, { backgroundColor: meta.color }]} />
                          <Text style={styles.plateChipText}>{p} kg</Text>
                        </View>
                      );
                    })}
                  </View>

                  {plateResult.leftoverPerSide > 0 && (
                    <Text style={styles.leftoverNote}>
                      Ajuste mínimo estándar: faltan {plateResult.leftoverPerSide} kg por lado respecto al disco de 1.25 kg.
                    </Text>
                  )}
                </>
              )}
            </View>

            {/* 3. Rampa de Calentamiento Progresivo */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Rampa de Calentamiento</Text>
                <Text style={styles.subHintText}>Sin fatigar tu serie top</Text>
              </View>

              {warmupSets.length === 0 ? (
                <Text style={styles.emptyWarmupText}>
                  Peso ligero o solo barra: realiza 1 serie suave de movilidad articular antes de empezar.
                </Text>
              ) : (
                <View style={styles.warmupList}>
                  {warmupSets.map((ws) => (
                    <View key={ws.step} style={styles.warmupRow}>
                      <View style={styles.warmupStepBadge}>
                        <Text style={styles.warmupStepText}>S{ws.step}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.warmupMainText}>
                          {ws.weightKg} kg × {ws.reps} reps
                          <Text style={styles.warmupPctText}> ({ws.percentLabel})</Text>
                        </Text>
                        <Text style={styles.warmupPlatesText}>
                          {ws.perSide.length > 0
                            ? `Por lado: ${ws.perSide.join(' + ')} kg`
                            : barKg > 0
                            ? `Solo barra (${barKg} kg)`
                            : 'Carga base'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* 4. 1RM Estimado y Zonas */}
            <View style={styles.sectionCard}>
              <View style={styles.oneRmHeader}>
                <View>
                  <Text style={styles.oneRmLabel}>1RM MÁXIMO ESTIMADO (EPLEY)</Text>
                  <Text style={styles.oneRmSub}>
                    Basado en {targetWeight} kg × {Math.min(repsCount, 12)} reps
                  </Text>
                </View>
                <View style={styles.oneRmBadge}>
                  <Text style={styles.oneRmValue}>{estimated1RM} kg</Text>
                </View>
              </View>

              {estimated1RM > 0 && (
                <View style={styles.zonesRow}>
                  <View style={styles.zoneItem}>
                    <Text style={styles.zoneTitle}>FUERZA (87.5%)</Text>
                    <Text style={styles.zoneWeight}>{trainingZones.strengthKg} kg</Text>
                  </View>
                  <View style={styles.zoneDivider} />
                  <View style={styles.zoneItem}>
                    <Text style={styles.zoneTitle}>HIPERTROFIA (75%)</Text>
                    <Text style={styles.zoneWeight}>{trainingZones.hypertrophyKg} kg</Text>
                  </View>
                  <View style={styles.zoneDivider} />
                  <View style={styles.zoneItem}>
                    <Text style={styles.zoneTitle}>TÉCNICA (60%)</Text>
                    <Text style={styles.zoneWeight}>{trainingZones.speedKg} kg</Text>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>

          {onApplyWeight && (
            <TouchableOpacity style={styles.applyBtn} onPress={handleApply} activeOpacity={0.85}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.text.inverse} />
              <Text style={styles.applyBtnText}>APLICAR {targetWeight} KG AL LOGBOOK</Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 17, 0.88)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.bg.deepCard,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1.5,
    borderColor: Colors.borderAccent,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  badgeText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.base,
    fontFamily: Fonts.bold,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scrollBody: {
    gap: Spacing.md,
    paddingBottom: Spacing.md,
  },
  controlsCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  controlCol: {
    flex: 1,
  },
  controlLabel: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.semibold,
    marginBottom: 4,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 44,
  },
  stepBtn: {
    paddingHorizontal: 10,
    height: '100%',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.07)',
  },
  stepBtnSmall: {
    width: 34,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.07)',
  },
  stepBtnText: {
    color: Colors.brand.primary,
    fontSize: 13,
    fontFamily: Fonts.bold,
  },
  weightInput: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: 16,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    padding: 0,
  },
  repsText: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: 16,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 32,
    justifyContent: 'center',
    borderRadius: Radius.full,
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickChipActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.16)',
    borderColor: Colors.brand.primary,
  },
  quickChipText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontFamily: Fonts.semibold,
  },
  quickChipTextActive: {
    color: Colors.brand.primary,
    fontFamily: Fonts.bold,
  },
  barSelectorRow: {
    flexDirection: 'row',
    gap: 6,
  },
  barChip: {
    flex: 1,
    minHeight: 36,
    paddingVertical: 7,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barChipActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  barChipText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontFamily: Fonts.semibold,
  },
  barChipTextActive: {
    color: Colors.text.inverse,
    fontFamily: Fonts.bold,
  },
  sectionCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    color: Colors.text.primary,
    fontSize: 13.5,
    fontFamily: Fonts.bold,
  },
  achievableTag: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.bold,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  subHintText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.regular,
  },
  barOnlyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg.deepCard,
  },
  barOnlyText: {
    flex: 1,
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.regular,
  },
  barbellVisualContainer: {
    height: 90,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  shaftLeft: {
    width: 34,
    height: 10,
    backgroundColor: '#64748B',
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
  },
  collarBlock: {
    width: 10,
    height: 26,
    backgroundColor: '#94A3B8',
    borderRadius: 2,
    marginRight: 2,
  },
  platesStack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  plateSlice: {
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.28)',
  },
  plateSliceText: {
    fontSize: 10,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  sleeveTip: {
    flex: 1,
    minWidth: 18,
    height: 12,
    backgroundColor: '#475569',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    marginLeft: 2,
  },
  plateChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  plateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  plateDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  plateChipText: {
    color: Colors.text.primary,
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },
  leftoverNote: {
    color: '#F59E0B',
    fontSize: 11,
    fontFamily: Fonts.medium,
  },
  emptyWarmupText: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.regular,
    lineHeight: 17,
  },
  warmupList: {
    gap: 8,
  },
  warmupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  warmupStepBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warmupStepText: {
    color: '#C4B5FD',
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  warmupMainText: {
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.bold,
  },
  warmupPctText: {
    color: Colors.brand.primary,
    fontFamily: Fonts.semibold,
  },
  warmupPlatesText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.regular,
    marginTop: 2,
  },
  oneRmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  oneRmLabel: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  oneRmSub: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.regular,
    marginTop: 2,
  },
  oneRmBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  oneRmValue: {
    color: Colors.accent.gold,
    fontSize: 16,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  zonesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  zoneItem: {
    flex: 1,
    alignItems: 'center',
  },
  zoneDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },
  zoneTitle: {
    color: Colors.text.muted,
    fontSize: 9.5,
    fontFamily: Fonts.bold,
  },
  zoneWeight: {
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brand.primary,
    minHeight: 48,
    borderRadius: Radius.full,
    marginTop: Spacing.xs,
  },
  applyBtnText: {
    color: Colors.text.inverse,
    fontSize: 14,
    fontFamily: Fonts.semibold,
  },
});
