import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TRAINING_PLANS, type TrainingPlan } from '../constants/plans';
import {
  scheduleWorkoutAlarm,
  scheduleHydrationReminders,
  scheduleQuestsReminder,
  cancelNotificationsByCategory,
} from '../services/notifications';
import { useUserStore } from './userStore';
import { useProgressStore } from './progressStore';
import { StreakEngine, getLocalDateKey } from '../services/streakEngine';
import { CortexDirective } from '../services/cortexDirectiveService';
import { normalizeToDateKey, safeParseJson } from '../services/dateUtils';
import type { HunterStatKey } from '../services/exerciseRoutineEngine';

export interface AlarmSettings {
  enabled: boolean;
  hour: number;
  minute: number;
  days: number[]; // 0 = Domingo, 1 = Lunes, etc.
  hydrationReminder: boolean;
  questsReminder: boolean;
}

const STORAGE_KEYS = {
  ACTIVE_PLAN: '@fitrise_active_plan_id',
  COMPLETED_DAYS: '@fitrise_completed_plan_days',
  COMPLETED_PLANS: '@fitrise_completed_plans_history',
  LAST_ROUTINE_DATE: '@fitrise_last_routine_date',
  ALARM_SETTINGS: '@fitrise_plan_alarm_settings',
  MANUAL_PLAN_DATE: '@fitrise_manual_daily_plan_date',
};

let planInitPromise: Promise<void> | null = null;

interface PlanStore {
  activePlanId: string;
  completedDayNumbers: number[];
  completedPlanIds: string[];
  lastRoutineDate: string;
  alarmSettings: AlarmSettings;
  isManualDailyOverrideDate: string;
  isLoaded: boolean;
  initialize: () => Promise<void>;
  setActivePlan: (planId: string, isManual?: boolean) => Promise<void>;
  completePlanDay: (dayNumber: number, primaryStat?: HunterStatKey) => Promise<{
    isDayCompleted: boolean;
    isPlanFullyCompleted: boolean;
    xpEarned: number;
  }>;
  isCurrentPlanCompleted: () => boolean;
  isTodayRoutineCompleted: () => boolean;
  getRecommendedNextPlan: () => TrainingPlan | undefined;
  resetCurrentPlanProgress: () => Promise<void>;
  updateAlarmSettings: (settings: Partial<AlarmSettings>) => Promise<void>;
  getActivePlan: () => TrainingPlan | undefined;
  syncCortexDailyDirective: (user: any) => Promise<void>;
  resetPlan: () => Promise<void>;
}

export const usePlanStore = create<PlanStore>((set, get) => ({
  activePlanId: 'daily_beginner_foundation',
  completedDayNumbers: [],
  completedPlanIds: [],
  lastRoutineDate: '',
  isManualDailyOverrideDate: '',
  isLoaded: false,
  alarmSettings: {
    enabled: true,
    hour: 8,
    minute: 0,
    days: [1, 2, 3, 4, 5], // Lunes a Viernes
    hydrationReminder: true,
    questsReminder: true,
  },

  initialize: async () => {
    if (get().isLoaded) return;
    if (planInitPromise) return planInitPromise;
    planInitPromise = (async () => {
      try {
        const [savedPlanId, savedDays, savedPlans, savedDate, savedAlarm, savedManualDate] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_PLAN),
          AsyncStorage.getItem(STORAGE_KEYS.COMPLETED_DAYS),
          AsyncStorage.getItem(STORAGE_KEYS.COMPLETED_PLANS),
          AsyncStorage.getItem(STORAGE_KEYS.LAST_ROUTINE_DATE),
          AsyncStorage.getItem(STORAGE_KEYS.ALARM_SETTINGS),
          AsyncStorage.getItem(STORAGE_KEYS.MANUAL_PLAN_DATE),
        ]);

        set({
          activePlanId: savedPlanId || 'daily_beginner_foundation',
          completedDayNumbers: safeParseJson<number[]>(savedDays, [], Array.isArray),
          completedPlanIds: safeParseJson<string[]>(savedPlans, [], Array.isArray),
          lastRoutineDate: savedDate || '',
          isManualDailyOverrideDate: savedManualDate || '',
          alarmSettings: safeParseJson<AlarmSettings>(
            savedAlarm,
            get().alarmSettings,
            (v): v is AlarmSettings => typeof v === 'object' && v !== null
          ),
          isLoaded: true,
        });
      } catch (e) {
        console.warn('Error inicializando PlanStore:', e);
        set({ isLoaded: true });
      } finally {
        planInitPromise = null;
      }
    })();
    return planInitPromise;
  },

  getActivePlan: () => {
    const { activePlanId } = get();
    return TRAINING_PLANS.find((p) => p.id === activePlanId) || TRAINING_PLANS[0];
  },

  isCurrentPlanCompleted: () => {
    const { completedDayNumbers, getActivePlan } = get();
    const plan = getActivePlan();
    if (!plan || !plan.daysSchedule || plan.daysSchedule.length === 0) return false;
    return completedDayNumbers.length >= plan.daysSchedule.length;
  },

  isTodayRoutineCompleted: () => {
    const { lastRoutineDate } = get();
    const todayKey = getLocalDateKey();
    if (lastRoutineDate === todayKey) return true;
    const circuitLogs = useProgressStore.getState().circuitLogs;
    return circuitLogs.some((c) => {
      if (c.type === 'quest') return false;
      const key = c.dateKey || normalizeToDateKey(c.date);
      return key === todayKey;
    });
  },

  getRecommendedNextPlan: () => {
    const { activePlanId } = get();
    const currentPlan = TRAINING_PLANS.find((p) => p.id === activePlanId);
    if (!currentPlan) return TRAINING_PLANS[1] || TRAINING_PLANS[0];

    // Progresión por jerarquía
    if (currentPlan.type === 'daily') {
      const weeklyPlan = TRAINING_PLANS.find((p) => p.type === 'weekly' && p.id !== activePlanId);
      if (weeklyPlan) return weeklyPlan;
    } else if (currentPlan.type === 'weekly') {
      const nextLevelPlan = TRAINING_PLANS.find(
        (p) => (p.type === 'monthly' || p.difficulty === 'Intermedio' || p.difficulty === 'Avanzado') && p.id !== activePlanId
      );
      if (nextLevelPlan) return nextLevelPlan;
    }

    const currentIndex = TRAINING_PLANS.findIndex((p) => p.id === activePlanId);
    return TRAINING_PLANS[(currentIndex + 1) % TRAINING_PLANS.length];
  },

  setActivePlan: async (planId: string, isManual: boolean = true) => {
    const todayKey = getLocalDateKey();
    const plan = TRAINING_PLANS.find((p) => p.id === planId);
    const manualDate = isManual && plan?.type === 'daily' ? todayKey : '';
    set({
      activePlanId: planId,
      completedDayNumbers: [],
      isManualDailyOverrideDate: manualDate,
    });
    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_PLAN, planId),
        AsyncStorage.setItem(STORAGE_KEYS.COMPLETED_DAYS, JSON.stringify([])),
        AsyncStorage.setItem(STORAGE_KEYS.MANUAL_PLAN_DATE, manualDate),
      ]);
    } catch (e) {
      console.warn('Error guardando plan activo:', e);
    }

    const { alarmSettings } = get();

    if (alarmSettings.enabled && plan) {
      await scheduleWorkoutAlarm(alarmSettings.hour, alarmSettings.minute, plan.title, alarmSettings.days);
    }
  },

  syncCortexDailyDirective: async (user: any) => {
    if (!get().isLoaded) {
      await get().initialize();
    }
    const { activePlanId, isManualDailyOverrideDate } = get();
    const currentPlan = TRAINING_PLANS.find((p) => p.id === activePlanId);
    const todayKey = getLocalDateKey();
    // Solo alinear si el plan actual es 'daily' y el usuario no eligió manualmente otro plan diario hoy
    if (!currentPlan || (currentPlan.type === 'daily' && isManualDailyOverrideDate !== todayKey)) {
      const directives = await CortexDirective.getCortexDirectives(user);
      if (directives.dailyPlan && directives.dailyPlan.id !== activePlanId) {
        await get().setActivePlan(directives.dailyPlan.id, false);
      }
    }
  },

  completePlanDay: async (dayNumber: number, primaryStat: HunterStatKey = 'strength') => {
    const { completedDayNumbers, getActivePlan, completedPlanIds, isTodayRoutineCompleted } = get();
    const plan = getActivePlan();
    if (!plan) return { isDayCompleted: false, isPlanFullyCompleted: false, xpEarned: 0 };

    const isAlreadyDone = completedDayNumbers.includes(dayNumber);
    const wasRoutineLoggedToday = isTodayRoutineCompleted();
    const dayData = plan.daysSchedule.find((d) => d.dayNumber === dayNumber);
    const xp = dayData?.xpReward || 100;
    const todayKey = getLocalDateKey();

    const updated = isAlreadyDone ? completedDayNumbers : [...completedDayNumbers, dayNumber];
    const isPlanFullyCompleted = updated.length >= plan.daysSchedule.length;

    let updatedCompletedPlans = completedPlanIds;
    if (isPlanFullyCompleted && !completedPlanIds.includes(plan.id)) {
      updatedCompletedPlans = [...completedPlanIds, plan.id];
    }

    set({
      completedDayNumbers: updated,
      completedPlanIds: updatedCompletedPlans,
      lastRoutineDate: todayKey,
    });

    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.COMPLETED_DAYS, JSON.stringify(updated)),
        AsyncStorage.setItem(STORAGE_KEYS.COMPLETED_PLANS, JSON.stringify(updatedCompletedPlans)),
        AsyncStorage.setItem(STORAGE_KEYS.LAST_ROUTINE_DATE, todayKey),
      ]);
    } catch (e) {
      console.warn('Error guardando progreso del plan:', e);
    }

    if (!isAlreadyDone) {
      await useUserStore.getState().addXP(xp, primaryStat);
    }

    if (!isAlreadyDone || !wasRoutineLoggedToday) {
      const currentUser = useUserStore.getState().user;
      if (currentUser) {
        await StreakEngine.recordRoutineCompleted(
          currentUser.uid,
          `${plan.title} - Día ${dayNumber}: ${dayData?.title || 'Circuito'}`,
          isAlreadyDone ? 0 : xp,
          'plan'
        );
      }
    }

    if (isPlanFullyCompleted && !completedPlanIds.includes(plan.id)) {
      const bonusXP = Math.round(plan.totalXPReward * 0.25);
      await useUserStore.getState().addXP(bonusXP, 'discipline');
    }

    return {
      isDayCompleted: true,
      isPlanFullyCompleted,
      xpEarned: isAlreadyDone ? 0 : xp,
    };
  },

  resetCurrentPlanProgress: async () => {
    set({ completedDayNumbers: [] });
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.COMPLETED_DAYS, JSON.stringify([]));
    } catch (e) {
      console.warn('Error reiniciando progreso del plan actual:', e);
    }
  },

  updateAlarmSettings: async (newSettings: Partial<AlarmSettings>) => {
    const current = get().alarmSettings;
    const updated = { ...current, ...newSettings };
    set({ alarmSettings: updated });

    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ALARM_SETTINGS, JSON.stringify(updated));
    } catch (e) {
      console.warn('Error guardando configuración de alarmas:', e);
    }

    const plan = get().getActivePlan();

    // Actualizar Alarma de Entrenamiento
    if (updated.enabled && plan) {
      await scheduleWorkoutAlarm(updated.hour, updated.minute, plan.title, updated.days);
    } else {
      await cancelNotificationsByCategory('workout');
    }

    // Actualizar Recordatorios de Agua
    await scheduleHydrationReminders(updated.hydrationReminder);

    // Actualizar Recordatorios de Misiones
    await scheduleQuestsReminder(updated.questsReminder, 20, 0);
  },

  resetPlan: async () => {
    planInitPromise = null;
    set({
      activePlanId: 'daily_beginner_foundation',
      completedDayNumbers: [],
      completedPlanIds: [],
      lastRoutineDate: '',
      isManualDailyOverrideDate: '',
      isLoaded: false,
    });
    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_PLAN, 'daily_beginner_foundation'),
        AsyncStorage.setItem(STORAGE_KEYS.COMPLETED_DAYS, JSON.stringify([])),
        AsyncStorage.setItem(STORAGE_KEYS.COMPLETED_PLANS, JSON.stringify([])),
        AsyncStorage.setItem(STORAGE_KEYS.LAST_ROUTINE_DATE, ''),
        AsyncStorage.setItem(STORAGE_KEYS.MANUAL_PLAN_DATE, ''),
      ]);
    } catch (e) {}
  },
}));
