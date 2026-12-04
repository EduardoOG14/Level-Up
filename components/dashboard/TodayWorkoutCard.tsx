import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import { TrainingPlan, PlanDay } from '../../constants/plans';

interface TodayWorkoutCardProps {
  activePlan: TrainingPlan | null;
  activePlanDay: number;
  isCompletedToday: boolean;
  completedTitle?: string;
  onStartTodayWorkout: () => void;
  onExplorePlans: () => void;
}

export function TodayWorkoutCard({
  activePlan,
  activePlanDay,
  isCompletedToday,
  completedTitle,
  onStartTodayWorkout,
  onExplorePlans,
}: TodayWorkoutCardProps) {
  if (!activePlan) {
    return (
      <View style={[styles.cardContainer, styles.cardEmpty]}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.systemBadgeDark}>
            <View style={styles.systemDotOrange} />
            <Text style={styles.systemBadgeTextOrange}>Sistema CORTEX</Text>
          </View>
          <Text style={styles.noPlanSub}>Directiva lista</Text>
        </View>

        <Text style={styles.noPlanTitle}>Directiva de Combate Computada</Text>
        <Text style={styles.noPlanDesc}>
          CORTEX ha preparado tu protocolo diario según tu rango y estado físico. Accede para iniciar tu misión obligatoria.
        </Text>

        <TouchableOpacity
          style={styles.selectPlanBtn}
          onPress={onExplorePlans}
          activeOpacity={0.85}
        >
          <Text style={styles.selectPlanBtnText}>Abrir Directiva CORTEX</Text>
          <Ionicons name="arrow-forward" size={16} color="#010101" />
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
          <View style={[styles.systemBadgeDark, { borderColor: 'rgba(16, 185, 129, 0.35)' }]}>
            <View style={[styles.systemDot, styles.systemDotGreen]} />
            <Text style={[styles.systemBadgeTextOrange, styles.systemBadgeTextGreen]}>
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
            {activePlan.emoji} {activePlan.title}
          </Text>
          <Text style={styles.dayFocusTitle} numberOfLines={1}>
            {completedTitle || currentDayInfo?.title || 'Entrenamiento Táctico'}
          </Text>
          <Text style={styles.dayFocusSubDark} numberOfLines={1}>
            {currentDayInfo?.focus || 'Fuerza, técnica y potencia neuromuscular'}
          </Text>
        </View>

        <View style={styles.completedBanner}>
          <Ionicons name="checkmark-circle" size={16} color="#10B981" />
          <Text style={styles.completedBannerText}>Completado hoy con honores</Text>
        </View>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={['#FB6514', '#E04D05']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.cardContainer, styles.cardContainerFeatured]}
    >
      {/* Header de la Directiva (Estilo Featured Card Figma) */}
      <View style={styles.cardHeaderRow}>
        <View style={styles.systemBadgeFeatured}>
          <View style={styles.systemDotWhite} />
          <Text style={styles.systemBadgeTextWhite}>Directiva de Hoy</Text>
        </View>
        <View style={styles.dayBadgeFeatured}>
          <Text style={styles.dayBadgeTextFeatured}>
            Día {activePlanDay} / {activePlan.daysSchedule.length}
          </Text>
        </View>
      </View>

      {/* Título y Enfoque del Día */}
      <View style={styles.planInfoBox}>
        <Text style={styles.planNameTagFeatured} numberOfLines={1}>
          {activePlan.emoji} {activePlan.title}
        </Text>
        <Text style={styles.dayFocusTitleFeatured} numberOfLines={2}>
          {currentDayInfo?.title || 'Entrenamiento Táctico'}
        </Text>
        <Text style={styles.dayFocusSubFeatured} numberOfLines={1}>
          {currentDayInfo?.focus || 'Fuerza, técnica y potencia neuromuscular'}
        </Text>
      </View>

      {/* Métricas rápidas */}
      <View style={styles.metricsRowFeatured}>
        <View style={styles.metricItem}>
          <Ionicons name="time-outline" size={14} color="#FFFFFF" />
          <Text style={styles.metricTextFeatured}>{currentDayInfo?.duration || 20} min</Text>
        </View>
        <View style={styles.metricDividerFeatured} />
        <View style={styles.metricItem}>
          <Ionicons name="barbell-outline" size={14} color="#FFFFFF" />
          <Text style={styles.metricTextFeatured}>{currentDayInfo?.exercisesCount || 4} ejercicios</Text>
        </View>
        <View style={styles.metricDividerFeatured} />
        <View style={styles.metricItem}>
          <Ionicons name="flash" size={14} color="#FFFFFF" />
          <Text style={styles.metricTextFeatured}>+{currentDayInfo?.xpReward || 100} XP</Text>
        </View>
      </View>

      {/* CTA Negro Estilo Figma Pricing Featured */}
      <TouchableOpacity
        style={styles.startWorkoutBtnFeatured}
        onPress={onStartTodayWorkout}
        activeOpacity={0.88}
      >
        <Text style={styles.startWorkoutBtnTextFeatured}>Iniciar Directiva de Hoy</Text>
        <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
      </TouchableOpacity>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.xs,
  },
  cardEmpty: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardContainerFeatured: {
    shadowColor: '#FB6514',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 6,
  },
  cardContainerDone: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  systemBadgeDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(251, 101, 20, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(251, 101, 20, 0.35)',
  },
  systemBadgeFeatured: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(1, 1, 1, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  systemDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  systemDotOrange: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FB6514',
  },
  systemDotWhite: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  systemDotGreen: {
    backgroundColor: '#10B981',
  },
  systemBadgeTextOrange: {
    color: '#FB6514',
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  systemBadgeTextWhite: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  systemBadgeTextGreen: {
    color: '#10B981',
  },
  dayBadgeDark: {
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  dayBadgeTextDark: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontFamily: Fonts.semibold,
  },
  dayBadgeFeatured: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  dayBadgeTextFeatured: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  planInfoBox: {
    marginVertical: 4,
  },
  planNameTagDark: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    marginBottom: 2,
  },
  planNameTagFeatured: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 12,
    fontFamily: Fonts.semibold,
    marginBottom: 4,
  },
  dayFocusTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: Fonts.bold,
  },
  dayFocusTitleFeatured: {
    color: '#FFFFFF',
    fontSize: 22,
    fontFamily: Fonts.bold,
    lineHeight: 27,
  },
  dayFocusSubDark: {
    color: Colors.text.muted,
    fontSize: 12,
    marginTop: 2,
  },
  dayFocusSubFeatured: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 13,
    fontFamily: Fonts.regular,
    marginTop: 4,
  },
  metricsRowFeatured: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    marginBottom: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metricDividerFeatured: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  metricTextFeatured: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  startWorkoutBtnFeatured: {
    backgroundColor: '#000000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.full,
  },
  startWorkoutBtnTextFeatured: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    marginTop: 10,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.28)',
  },
  completedBannerText: {
    color: '#10B981',
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  noPlanTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: Fonts.bold,
    marginTop: 4,
  },
  noPlanDesc: {
    color: Colors.text.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: 14,
  },
  noPlanSub: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.medium,
  },
  selectPlanBtn: {
    backgroundColor: '#FB6514',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: Radius.full,
  },
  selectPlanBtnText: {
    color: '#010101',
    fontSize: 13,
    fontFamily: Fonts.bold,
  },
});
