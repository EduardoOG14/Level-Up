import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { useLogbookStore } from '../../stores/logbookStore';
import { calculateEpley1RM } from '../../services/strengthMath';
import { PlateWarmupModal } from './PlateWarmupModal';

interface ExerciseLogbookCardProps {
  exerciseId: string;
  exerciseName: string;
  currentSet: number;
  totalSets: number;
  uid: string;
  targetRepsLabel?: string;
}

export function ExerciseLogbookCard({
  exerciseId,
  exerciseName,
  currentSet,
  totalSets,
  uid,
  targetRepsLabel,
}: ExerciseLogbookCardProps) {
  const { getLastSession, saveSetLog, initialize, isLoaded } = useLogbookStore();

  const [weight, setWeight] = useState<string>('0');
  const [reps, setReps] = useState<string>('10');
  const [isSaved, setIsSaved] = useState(false);
  const [showPlateModal, setShowPlateModal] = useState(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!uid) return;

    (async () => {
      if (!isLoaded) {
        await initialize(uid);
      }
      if (!active) return;
      const last = getLastSession(exerciseId);
      if (last) {
        setWeight(last.weightKg > 0 ? last.weightKg.toString() : '0');
        setReps(last.reps > 0 ? last.reps.toString() : '10');
      }
    })();

    return () => {
      active = false;
    };
  }, [exerciseId, uid, isLoaded]);

  const lastSession = getLastSession(exerciseId);

  const parseWeightInput = (raw: string) => {
    const val = parseFloat(raw.replace(',', '.'));
    return Number.isFinite(val) ? Math.max(0, val) : 0;
  };

  const handleSaveSet = async () => {
    const numWeight = parseWeightInput(weight);
    const numReps = parseInt(reps, 10) || 0;
    await saveSetLog(exerciseId, currentSet, numWeight, numReps, uid, exerciseName);
    setIsSaved(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setIsSaved(false), 2000);
  };

  const currentWeightNum = parseWeightInput(weight);
  const currentRepsNum = parseInt(reps, 10) || 0;
  const live1RM = calculateEpley1RM(currentWeightNum, currentRepsNum);

  const adjustWeight = (delta: number) => {
    const cur = parseWeightInput(weight);
    const next = Math.max(0, Number((cur + delta).toFixed(1)));
    setWeight(next.toString());
  };

  const adjustReps = (delta: number) => {
    const cur = parseInt(reps, 10) || 0;
    const next = Math.max(1, cur + delta);
    setReps(next.toString());
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleBadge}>
          <Ionicons name="barbell-outline" size={13} color={Colors.brand.primary} />
          <Text style={styles.titleBadgeText}>LOGBOOK • ESTACIÓN {currentSet}/{totalSets}</Text>
        </View>

        {lastSession && (lastSession.weightKg > 0 || lastSession.reps > 0) ? (
          <View style={styles.lastSessionPill}>
            <Text style={styles.lastSessionText}>
              Última vez: {lastSession.weightKg > 0 ? `${lastSession.weightKg} kg × ` : ''}{lastSession.reps} reps
            </Text>
          </View>
        ) : (
          <Text style={styles.noLastSessionText}>Sin registro previo</Text>
        )}
      </View>

      <View style={styles.inputsRow}>
        {/* Input Carga / Peso */}
        <View style={styles.inputCol}>
          <Text style={styles.inputLabel}>CARGA (KG)</Text>
          <View style={styles.stepperBox}>
            <TouchableOpacity onPress={() => adjustWeight(-2.5)} style={styles.stepBtn}>
              <Text style={styles.stepBtnText}>-</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.textInput}
              keyboardType="numeric"
              value={weight}
              onChangeText={setWeight}
              selectTextOnFocus
            />
            <TouchableOpacity onPress={() => adjustWeight(2.5)} style={styles.stepBtn}>
              <Text style={styles.stepBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Input Repeticiones Reales */}
        <View style={styles.inputCol}>
          <Text style={styles.inputLabel}>REPS REALES</Text>
          <View style={styles.stepperBox}>
            <TouchableOpacity onPress={() => adjustReps(-1)} style={styles.stepBtn}>
              <Text style={styles.stepBtnText}>-</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.textInput}
              keyboardType="number-pad"
              value={reps}
              onChangeText={setReps}
              selectTextOnFocus
            />
            <TouchableOpacity onPress={() => adjustReps(1)} style={styles.stepBtn}>
              <Text style={styles.stepBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Botón Guardar Serie */}
        <TouchableOpacity
          style={[styles.saveBtn, isSaved && styles.saveBtnSuccess]}
          onPress={handleSaveSet}
          activeOpacity={0.8}
        >
          <Ionicons
            name={isSaved ? 'checkmark-circle' : 'save-outline'}
            size={16}
            color={isSaved ? '#10B981' : Colors.text.inverse}
          />
          <Text style={[styles.saveBtnText, isSaved && styles.saveBtnTextSuccess]}>
            {isSaved ? 'OK' : 'ANOTAR'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Utilidad Rápida: 1RM Estimado + Calculadora de Discos & Calentamiento */}
      <View style={styles.toolsFooterRow}>
        <View style={styles.oneRmPill}>
          <Ionicons name="analytics-outline" size={12} color={live1RM > 0 ? '#F59E0B' : Colors.text.muted} />
          <Text style={[styles.oneRmPillText, live1RM > 0 && styles.oneRmPillTextActive]}>
            {live1RM > 0 ? `1RM est: ${live1RM} kg` : '1RM disponible con carga'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.platesToolBtn}
          onPress={() => setShowPlateModal(true)}
          activeOpacity={0.75}
        >
          <Ionicons name="calculator-outline" size={13} color={Colors.brand.primary} />
          <Text style={styles.platesToolBtnText}>Discos y Rampa</Text>
        </TouchableOpacity>
      </View>

      <PlateWarmupModal
        visible={showPlateModal}
        onClose={() => setShowPlateModal(false)}
        initialWeightKg={currentWeightNum > 0 ? currentWeightNum : 60}
        initialReps={currentRepsNum > 0 ? currentRepsNum : 8}
        exerciseName={exerciseName}
        onApplyWeight={(nextKg) => setWeight(String(nextKg))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginVertical: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  titleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  titleBadgeText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.4,
  },
  lastSessionPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  lastSessionText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.semibold,
  },
  noLastSessionText: {
    color: Colors.text.muted,
    fontSize: 11,
  },
  inputsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.bold,
    marginBottom: 3,
    letterSpacing: 0.3,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    height: 42,
  },
  stepBtn: {
    width: 34,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  stepBtnText: {
    color: Colors.brand.primary,
    fontSize: 15,
    fontFamily: Fonts.extrabold,
  },
  textInput: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.extrabold,
    textAlign: 'center',
    padding: 0,
  },
  saveBtn: {
    backgroundColor: Colors.brand.primary,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  saveBtnSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  saveBtnText: {
    color: Colors.text.inverse,
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.4,
  },
  saveBtnTextSuccess: {
    color: '#10B981',
  },
  toolsFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  oneRmPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  oneRmPillText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.medium,
  },
  oneRmPillTextActive: {
    color: '#F59E0B',
    fontFamily: Fonts.bold,
  },
  platesToolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 32,
  },
  platesToolBtnText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
});
