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
          <Ionicons
            name={isRestDay && !isFullDay ? 'shield-checkmark-outline' : 'flame-outline'}
            size={16}
            color={isRestDay && !isFullDay ? Colors.brand.success : Colors.brand.primary}
          />
          <Text style={[styles.streakNumber, isRestDay && !isFullDay && styles.streakNumberRestDay]}>{streak}</Text>
          <Text style={[styles.streakUnit, isRestDay && !isFullDay && styles.streakUnitRestDay]}>{streak === 1 ? 'día' : 'días'}</Text>
        </View>

        <View style={styles.headerTexts}>
          <View style={styles.systemTagRow}>
            <View style={[styles.statusDot, isFullDay ? styles.statusDotGreen : isPenaltyActive ? styles.statusDotDanger : styles.statusDotCyan]} />
            <Text style={[styles.systemTag, isRestDay && !isFullDay && { color: Colors.brand.primary }]}>
              {isFullDay
                ? 'Racha blindada y avanzada'
                : isPenaltyActive
                ? 'Zona de castigo activa'
                : isRestDay
                ? 'Descanso programado • Racha protegida'
                : 'Pacto de racha diario'}
            </Text>
          </View>
          <Text style={styles.hintText}>
            {isFullDay
              ? 'Has cumplido el 100% de las misiones y la rutina de hoy.'
              : isRestDay
              ? 'Hoy es tu día de recuperación programado. Tu racha está protegida y entrenar sumará como bonus.'
              : 'La racha avanza solo al completar las misiones y tu rutina del día.'}
          </Text>
        </View>

        <View style={[styles.criteriaPill, isFullDay ? styles.criteriaPillGreen : isRestDay ? styles.criteriaPillCyan : styles.criteriaPillNeutral]}>
          <Text style={[styles.criteriaPillText, isFullDay ? styles.criteriaPillTextGreen : isRestDay ? styles.criteriaPillTextCyan : styles.criteriaPillTextNeutral]}>
            {isFullDay ? '2/2' : isRestDay ? 'Seguro' : `${completedCriteriaCount}/2`}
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
              {areQuestsCompleted ? 'Listo' : `${questsCompletedCount}/${totalQuests}`}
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
              {isRoutineCompleted ? 'Listo' : 'Pendiente'}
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
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  cardComplete: {
    borderColor: 'rgba(76, 195, 138, 0.30)',
    backgroundColor: Colors.bg.card,
  },
  cardPenalty: {
    borderColor: 'rgba(229, 72, 77, 0.35)',
    backgroundColor: Colors.bg.card,
  },
  cardRestDay: {
    borderColor: Colors.borderAccent,
    backgroundColor: Colors.bg.card,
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
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 8,
    paddingVertical: 8,
    minWidth: 52,
    gap: 2,
  },
  streakBadgeRestDay: {
    borderColor: 'rgba(76, 195, 138, 0.30)',
  },
  streakNumber: {
    color: Colors.text.primary,
    fontSize: 16,
    fontFamily: Fonts.semibold,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
  streakNumberRestDay: {
    color: Colors.brand.success,
  },
  streakUnit: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.medium,
  },
  streakUnitRestDay: {
    color: Colors.brand.success,
  },
  headerTexts: {
    flex: 1,
  },
  systemTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDotGreen: {
    backgroundColor: Colors.brand.success,
  },
  statusDotDanger: {
    backgroundColor: Colors.brand.danger,
  },
  statusDotCyan: {
    backgroundColor: Colors.brand.primary,
  },
  systemTag: {
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.medium,
  },
  hintText: {
    color: Colors.text.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  criteriaPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  criteriaPillGreen: {
    backgroundColor: 'rgba(76, 195, 138, 0.14)',
    borderColor: 'rgba(76, 195, 138, 0.30)',
  },
  criteriaPillCyan: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderColor: Colors.borderAccent,
  },
  criteriaPillNeutral: {
    backgroundColor: Colors.bg.elevated,
    borderColor: Colors.border,
  },
  criteriaPillText: {
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  criteriaPillTextGreen: {
    color: Colors.brand.success,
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
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.md,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  checkItemDone: {
    backgroundColor: 'rgba(76, 195, 138, 0.08)',
    borderColor: 'rgba(76, 195, 138, 0.25)',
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
    backgroundColor: Colors.brand.success,
    borderColor: Colors.brand.success,
  },
  checkLabel: {
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.medium,
  },
  checkLabelDone: {
    color: Colors.brand.success,
  },
  checkSub: {
    color: Colors.text.muted,
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  statusBadgeGreen: {
    backgroundColor: 'rgba(76, 195, 138, 0.14)',
  },
  statusBadgeNeutral: {
    backgroundColor: Colors.bg.card,
  },
  statusBadgeText: {
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  statusBadgeTextGreen: {
    color: Colors.brand.success,
  },
  statusBadgeTextNeutral: {
    color: Colors.text.secondary,
  },
  shieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  shieldText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.regular,
  },
});
