import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import { TrainingPlan, PlanDay } from '../../constants/plans';

interface TodayWorkoutCardProps {
  activePlan: TrainingPlan | null;
  activePlanDay: number;
  isCompletedToday: boolean;
  completedTitle?: string;
  onStartTodayWorkout: () => void;
  onPreviewWorkout?: () => void;
  onExplorePlans: () => void;
}

export function TodayWorkoutCard({
  activePlan,
  activePlanDay,
  isCompletedToday,
  completedTitle,
  onStartTodayWorkout,
  onPreviewWorkout,
  onExplorePlans,
}: TodayWorkoutCardProps) {
  if (!activePlan) {
    return (
      <View style={[styles.cardContainer, styles.cardEmpty]}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.systemBadgeDark}>
            <View style={styles.systemDotCyan} />
            <Text style={styles.systemBadgeTextCyan}>Sistema CORTEX</Text>
          </View>
          <Text style={styles.noPlanSub}>Directiva lista</Text>
        </View>

        <Text style={styles.noPlanTitle}>Directiva de Combate Computada</Text>
        <Text style={styles.noPlanDesc}>
          El Sistema ha preparado tu protocolo diario según tu rango y nivel físico. Elige una mazmorra para comenzar.
        </Text>

        <TouchableOpacity
          style={styles.selectPlanBtn}
          onPress={onExplorePlans}
          activeOpacity={0.85}
        >
          <Ionicons name="play" size={16} color={Colors.text.inverse} />
          <Text style={styles.selectPlanBtnText}>Elegir Rutina del Día</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentDayInfo: PlanDay | undefined = activePlan.daysSchedule.find(
    (d) => d.dayNumber === activePlanDay
  ) || activePlan.daysSchedule[0];

  if (isCompletedToday) {
    return (
      <View style={[styles.cardContainer, styles.cardContainerDone]}>
        <View style={styles.cardHeaderRow}>
          <View style={[styles.systemBadgeDark, { borderColor: 'rgba(16, 185, 129, 0.35)', backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
            <View style={[styles.systemDot, styles.systemDotGreen]} />
            <Text style={[styles.systemBadgeTextCyan, styles.systemBadgeTextGreen]}>
              Directiva Cumplida
            </Text>
          </View>
          <View style={styles.dayBadgeDark}>
            <Text style={styles.dayBadgeTextDark}>
              Día {activePlanDay} de {activePlan.daysSchedule.length}
            </Text>
          </View>
        </View>

        <View style={styles.planInfoBox}>
          <Text style={styles.planNameTagDark} numberOfLines={1}>
            {activePlan.title}
          </Text>
          <Text style={styles.dayFocusTitle} numberOfLines={1}>
            {completedTitle || currentDayInfo?.title || 'Entrenamiento'}
          </Text>
          <Text style={styles.dayFocusSubDark} numberOfLines={1}>
            {currentDayInfo?.focus || 'Fuerza, técnica y control'}
          </Text>
        </View>

        <View style={styles.completedBanner}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.brand.success} />
          <Text style={styles.completedBannerText}>Completado hoy</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.cardContainer, styles.cardContainerFeatured]}>
      {/* Cabecera de sesión */}
      <View style={styles.cardHeaderRow}>
        <View style={styles.systemBadgeFeatured}>
          <View style={styles.systemDotCyan} />
          <Text style={styles.systemBadgeTextCyan}>Misión de hoy</Text>
        </View>
        <View style={styles.dayBadgeFeatured}>
          <Text style={styles.dayBadgeTextFeatured}>
            Día {activePlanDay} / {activePlan.daysSchedule.length}
          </Text>
        </View>
      </View>

      {/* Título y enfoque del día */}
      <View style={styles.planInfoBox}>
        <Text style={styles.planNameTagFeatured} numberOfLines={1}>
          {activePlan.title}
        </Text>
        <Text style={styles.dayFocusTitleFeatured} numberOfLines={2}>
          {currentDayInfo?.title || 'Entrenamiento del día'}
        </Text>
        <Text style={styles.dayFocusSubFeatured} numberOfLines={1}>
          {currentDayInfo?.focus || 'Fuerza, técnica y control'}
        </Text>
      </View>

      {/* Métricas rápidas */}
      <View style={styles.metricsRowFeatured}>
        <View style={styles.metricItem}>
          <Ionicons name="time-outline" size={16} color={Colors.text.secondary} />
          <Text style={styles.metricTextFeatured}>{currentDayInfo?.duration || 20} min</Text>
        </View>
        <View style={styles.metricDividerFeatured} />
        <View style={styles.metricItem}>
          <Ionicons name="barbell-outline" size={16} color={Colors.text.secondary} />
          <Text style={styles.metricTextFeatured}>{currentDayInfo?.exercisesCount || 4} ejercicios</Text>
        </View>
        <View style={styles.metricDividerFeatured} />
        <View style={styles.metricItem}>
          <Ionicons name="flash-outline" size={16} color={Colors.brand.gold} />
          <Text style={styles.metricTextFeatured}>+{currentDayInfo?.xpReward || 100} XP</Text>
        </View>
      </View>

      {/* CTA Primario Inequívoco (1 toque -> directo al Ejercicio #1) */}
      <TouchableOpacity
        style={styles.startWorkoutBtnFeatured}
        onPress={onStartTodayWorkout}
        activeOpacity={0.88}
      >
        <Ionicons name="play" size={16} color={Colors.text.inverse} />
        <Text style={styles.startWorkoutBtnTextFeatured}>Iniciar rutina de hoy</Text>
      </TouchableOpacity>

      {onPreviewWorkout && (
        <TouchableOpacity
          style={styles.previewLinkBtn}
          onPress={onPreviewWorkout}
          activeOpacity={0.75}
        >
          <Ionicons name="list-outline" size={16} color={Colors.text.secondary} />
          <Text style={styles.previewLinkText}>Ver ejercicios del circuito</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.xs,
  },
  cardEmpty: {
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardContainerFeatured: {
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  cardContainerDone: {
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  systemBadgeDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  systemBadgeFeatured: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 229, 255, 0.10)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  systemDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  systemDotCyan: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.brand.primary,
  },
  systemDotGreen: {
    backgroundColor: Colors.brand.success,
  },
  systemBadgeTextCyan: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  systemBadgeTextGreen: {
    color: Colors.brand.success,
  },
  dayBadgeDark: {
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  dayBadgeTextDark: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  dayBadgeFeatured: {
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dayBadgeTextFeatured: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  planInfoBox: {
    marginVertical: 4,
  },
  planNameTagDark: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontFamily: Fonts.regular,
    marginBottom: 4,
  },
  planNameTagFeatured: {
    color: Colors.brand.primary,
    fontSize: 13,
    fontFamily: Fonts.medium,
    marginBottom: 4,
  },
  dayFocusTitle: {
    color: Colors.text.primary,
    fontSize: 18,
    fontFamily: Fonts.semibold,
  },
  dayFocusTitleFeatured: {
    color: Colors.text.primary,
    fontSize: 22,
    fontFamily: Fonts.semibold,
    lineHeight: 28,
  },
  dayFocusSubDark: {
    color: Colors.text.muted,
    fontSize: 13,
    marginTop: 4,
  },
  dayFocusSubFeatured: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontFamily: Fonts.regular,
    marginTop: 4,
  },
  metricsRowFeatured: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    marginBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricDividerFeatured: {
    width: 1,
    height: 12,
    backgroundColor: Colors.border,
  },
  metricTextFeatured: {
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  startWorkoutBtnFeatured: {
    backgroundColor: Colors.brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  startWorkoutBtnTextFeatured: {
    color: Colors.text.inverse,
    fontSize: 15,
    fontFamily: Fonts.semibold,
  },
  previewLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 40,
    paddingTop: 12,
    paddingBottom: 4,
  },
  previewLinkText: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontFamily: Fonts.medium,
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: 12,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(76, 195, 138, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(76, 195, 138, 0.25)',
  },
  completedBannerText: {
    color: Colors.brand.success,
    fontSize: 13,
    fontFamily: Fonts.medium,
  },
  noPlanTitle: {
    color: Colors.text.primary,
    fontSize: 18,
    fontFamily: Fonts.semibold,
    marginTop: 4,
  },
  noPlanDesc: {
    color: Colors.text.secondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
    marginBottom: 16,
  },
  noPlanSub: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.regular,
  },
  selectPlanBtn: {
    backgroundColor: Colors.brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  selectPlanBtnText: {
    color: Colors.text.inverse,
    fontSize: 14,
    fontFamily: Fonts.semibold,
  },
});
