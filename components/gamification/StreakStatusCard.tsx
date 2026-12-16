import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';

interface StreakStatusCardProps {
  streak: number;
  questsCompletedCount: number;
  totalQuests?: number;
  areQuestsCompleted: boolean;
  isRoutineCompleted: boolean;
  routineTitle?: string;
  isPenaltyActive?: boolean;
  shieldsCount?: number;
  isRestDay?: boolean;
  onPressQuests?: () => void;
  onPressRoutine?: () => void;
}

export function StreakStatusCard({
  streak,
  questsCompletedCount,
  totalQuests = 5,
  areQuestsCompleted,
  isRoutineCompleted,
  routineTitle,
  isPenaltyActive = false,
  shieldsCount,
  isRestDay = false,
  onPressQuests,
  onPressRoutine,
}: StreakStatusCardProps) {
  const isFullDay = areQuestsCompleted && isRoutineCompleted;
  const completedCriteriaCount = (areQuestsCompleted ? 1 : 0) + (isRoutineCompleted ? 1 : 0);

  return (
    <View style={[styles.card, isFullDay ? styles.cardComplete : isPenaltyActive ? styles.cardPenalty : isRestDay ? styles.cardRestDay : styles.cardPending]}>
      {/* Header con Estado de Racha */}
      <View style={styles.headerRow}>
        <View style={[styles.streakBadge, isRestDay && !isFullDay && styles.streakBadgeRestDay]}>
          <Text style={styles.streakFlame}>{isRestDay && !isFullDay ? '🛡️' : '🔥'}</Text>
          <Text style={[styles.streakNumber, isRestDay && !isFullDay && styles.streakNumberRestDay]}>{streak}</Text>
          <Text style={[styles.streakUnit, isRestDay && !isFullDay && styles.streakUnitRestDay]}>{streak === 1 ? 'DÍA' : 'DÍAS'}</Text>
        </View>

        <View style={styles.headerTexts}>
          <View style={styles.systemTagRow}>
            <View style={[styles.statusDot, isFullDay ? styles.statusDotGreen : isPenaltyActive ? styles.statusDotDanger : styles.statusDotCyan]} />
            <Text style={[styles.systemTag, isRestDay && !isFullDay && { color: Colors.brand.primary }]}>
              {isFullDay
                ? 'RACHA BLINDADA Y AVANZADA'
                : isPenaltyActive
                ? '⚠️ ZONA DE CASTIGO ACTIVA'
                : isRestDay
                ? '🛡️ DESCANSO TÁCTICO • RACHA PROTEGIDA'
                : 'PACTO DE RACHA DIARIO'}
            </Text>
          </View>
          <Text style={styles.hintText}>
            {isFullDay
              ? 'Has cumplido el 100% de las misiones y la rutina de hoy.'
              : isRestDay
              ? 'Hoy es tu día de recuperación programado. Tu racha está protegida y no se cortará. Entrenar hoy sumará como bonus.'
              : 'La racha se mantiene SÓLO si completas las misiones y tu rutina.'}
          </Text>
        </View>

        <View style={[styles.criteriaPill, isFullDay ? styles.criteriaPillGreen : isRestDay ? styles.criteriaPillCyan : styles.criteriaPillNeutral]}>
          <Text style={[styles.criteriaPillText, isFullDay ? styles.criteriaPillTextGreen : isRestDay ? styles.criteriaPillTextCyan : styles.criteriaPillTextNeutral]}>
            {isFullDay ? '2/2' : isRestDay ? 'SEGURO 🛡️' : `${completedCriteriaCount}/2`}
          </Text>
        </View>
      </View>

      {/* Checklist de los 2 Requisitos Obligatorios */}
      <View style={styles.checklist}>
        {/* Requisito 1: Misiones Diarias */}
        <TouchableOpacity
          style={[styles.checkItem, areQuestsCompleted && styles.checkItemDone]}
          onPress={onPressQuests}
          activeOpacity={0.75}
        >
          <View style={[styles.checkBox, areQuestsCompleted && styles.checkBoxDone]}>
            <Ionicons
              name={areQuestsCompleted ? 'checkmark' : 'ellipse-outline'}
              size={15}
              color={areQuestsCompleted ? Colors.text.inverse : '#94A3B8'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.checkLabel, areQuestsCompleted && styles.checkLabelDone]}>
              1. Misiones Diarias
            </Text>
            <Text style={styles.checkSub}>
              {areQuestsCompleted
                ? '5 de 5 directivas completadas'
                : `${questsCompletedCount} de ${totalQuests} completadas`}
            </Text>
          </View>
          <View style={[styles.statusBadge, areQuestsCompleted ? styles.statusBadgeGreen : styles.statusBadgeNeutral]}>
            <Text style={[styles.statusBadgeText, areQuestsCompleted ? styles.statusBadgeTextGreen : styles.statusBadgeTextNeutral]}>
              {areQuestsCompleted ? '✓ LISTO' : `${questsCompletedCount}/${totalQuests}`}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Requisito 2: Rutina del Día */}
        <TouchableOpacity
          style={[styles.checkItem, isRoutineCompleted && styles.checkItemDone]}
          onPress={onPressRoutine}
          disabled={isRoutineCompleted}
          activeOpacity={0.75}
        >
          <View style={[styles.checkBox, isRoutineCompleted && styles.checkBoxDone]}>
            <Ionicons
              name={isRoutineCompleted ? 'checkmark' : 'ellipse-outline'}
              size={15}
              color={isRoutineCompleted ? Colors.text.inverse : '#94A3B8'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.checkLabel, isRoutineCompleted && styles.checkLabelDone]}>
              2. Rutina del Día
            </Text>
            <Text style={styles.checkSub} numberOfLines={1}>
              {isRoutineCompleted
                ? routineTitle || 'Circuito completado hoy'
                : 'Plan activo o circuito de combate'}
            </Text>
          </View>
          <View style={[styles.statusBadge, isRoutineCompleted ? styles.statusBadgeGreen : styles.statusBadgeNeutral]}>
            <Text style={[styles.statusBadgeText, isRoutineCompleted ? styles.statusBadgeTextGreen : styles.statusBadgeTextNeutral]}>
              {isRoutineCompleted ? '✓ LISTO' : 'PENDIENTE'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Escudo Protector de Racha */}
      {typeof shieldsCount === 'number' && (
        <View style={styles.shieldRow}>
          <Ionicons name="shield-checkmark" size={13} color={Colors.brand.primary} />
          <Text style={styles.shieldText}>
            {shieldsCount > 0
              ? `${shieldsCount} ${shieldsCount === 1 ? 'Escudo Protector disponible' : 'Escudos Protectores disponibles'}`
              : '0 Escudos Protectores • Gana 1 cada 7 días de racha'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  cardComplete: {
    borderColor: 'rgba(16, 185, 129, 0.45)',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
  },
  cardPenalty: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
    backgroundColor: 'rgba(239, 68, 68, 0.06)',
  },
  cardRestDay: {
    borderColor: Colors.borderAccent,
    backgroundColor: 'rgba(0, 229, 255, 0.05)',
  },
  cardPending: {
    borderColor: Colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.sm,
  },
  streakBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.md,
    paddingHorizontal: 8,
    paddingVertical: 5,
    minWidth: 50,
  },
  streakBadgeRestDay: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.45)',
  },
  streakFlame: {
    fontSize: 14,
  },
  streakNumber: {
    color: Colors.brand.primary,
    fontSize: 16,
    fontFamily: Fonts.bold,
    lineHeight: 18,
  },
  streakNumberRestDay: {
    color: '#10B981',
  },
  streakUnit: {
    color: Colors.brand.primary,
    fontSize: 8,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  streakUnitRestDay: {
    color: '#10B981',
  },
  headerTexts: {
    flex: 1,
  },
  systemTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDotGreen: {
    backgroundColor: '#10B981',
  },
  statusDotDanger: {
    backgroundColor: '#EF4444',
  },
  statusDotCyan: {
    backgroundColor: Colors.brand.primary,
  },
  systemTag: {
    color: Colors.text.secondary,
    fontSize: 10.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  hintText: {
    color: Colors.text.muted,
    fontSize: 11.5,
    lineHeight: 16,
  },
  criteriaPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  criteriaPillGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10B981',
  },
  criteriaPillCyan: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderColor: Colors.brand.primary,
  },
  criteriaPillNeutral: {
    backgroundColor: Colors.bg.card,
    borderColor: Colors.border,
  },
  criteriaPillText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  criteriaPillTextGreen: {
    color: '#10B981',
  },
  criteriaPillTextCyan: {
    color: Colors.brand.primary,
  },
  criteriaPillTextNeutral: {
    color: Colors.text.secondary,
  },
  checklist: {
    gap: 8,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    padding: 11,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  checkItemDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.06)',
    borderColor: 'rgba(16, 185, 129, 0.28)',
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.text.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkBoxDone: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  checkLabel: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontFamily: Fonts.bold,
  },
  checkLabelDone: {
    color: '#10B981',
  },
  checkSub: {
    color: Colors.text.muted,
    fontSize: 10.5,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusBadgeGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusBadgeNeutral: {
    backgroundColor: Colors.bg.elevated,
  },
  statusBadgeText: {
    fontSize: 10,
    fontFamily: Fonts.bold,
  },
  statusBadgeTextGreen: {
    color: '#10B981',
  },
  statusBadgeTextNeutral: {
    color: Colors.text.secondary,
  },
  shieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  shieldText: {
    color: Colors.brand.primary,
    fontSize: 10.5,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.2,
  },
});
