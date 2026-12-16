import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserStore } from '../stores/userStore';
import { useProgressStore } from '../stores/progressStore';
import { usePenaltyStore } from '../stores/penaltyStore';
import { Haptics } from './haptics';
import { SoundEffects } from './soundEffects';
import { StreakShieldService } from './streakShieldService';
import {
  getLocalDateKey,
  getYesterdayDateKey,
  isDateKeyRecentOrAfter,
  normalizeToDateKey,
  safeParseJson,
} from './dateUtils';

export { getLocalDateKey, getYesterdayDateKey };

export interface DailyStreakStatus {
  dateKey: string;
  areQuestsCompleted: boolean;
  questsCompletedCount: number;
  isRoutineCompleted: boolean;
  completedRoutineTitle?: string;
  isFullDayCompleted: boolean;
  isStreakAdvancedToday: boolean;
  currentStreak: number;
  shieldsAvailable?: number;
  wasShieldActivatedToday?: boolean;
  isRestDay?: boolean;
  restDayLabel?: string;
}

export interface StreakAdvanceResult {
  advanced: boolean;
  newStreak: number;
  alreadyAdvancedToday: boolean;
  missing?: 'quests' | 'routine';
  isFullDayCompleted: boolean;
}

export const getLastRequiredWorkoutDateKey = (
  workoutDays: number[] = [1, 2, 3, 4, 5],
  fromDate: Date = new Date()
): string => {
  const safeDays = workoutDays.length > 0 ? workoutDays : [1, 2, 3, 4, 5];
  const d = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  for (let i = 1; i <= 14; i++) {
    d.setDate(d.getDate() - 1);
    if (safeDays.includes(d.getDay())) {
      return getLocalDateKey(d);
    }
  }
  return getYesterdayDateKey(fromDate);
};

// Cola secuencial para serializar operaciones de racha sin carreras entre sí
let streakQueue: Promise<unknown> = Promise.resolve();
function enqueueStreakOp<T>(op: () => Promise<T>): Promise<T> {
  const next = streakQueue.then(op, op);
  streakQueue = next.catch(() => {});
  return next;
}

class StreakEngineService {
  async getDailyStatus(uid: string): Promise<DailyStreakStatus> {
    const todayKey = getLocalDateKey();
    const currentUser = useUserStore.getState().user;
    const currentStreak = currentUser?.streak || 0;

    try {
      const questsKey = `@fitrise_daily_quests_${uid}_${todayKey}`;
      const questsRaw = await AsyncStorage.getItem(questsKey);
      let areQuestsCompleted = false;
      let questsCompletedCount = 0;

      const questsList = safeParseJson<any[]>(questsRaw, [], Array.isArray);
      if (questsList.length > 0) {
        questsCompletedCount = questsList.filter((q: any) => q?.completed).length;
        areQuestsCompleted = questsList.length >= 5 && questsList.every((q: any) => q?.completed);
      }

      if (!areQuestsCompleted) {
        const completedQuestDays = useProgressStore.getState().completedQuestDays;
        if (completedQuestDays.includes(todayKey)) {
          areQuestsCompleted = true;
          questsCompletedCount = 5;
        }
      }

      const routineKey = `@fitrise_routine_completed_${uid}_${todayKey}`;
      const routineRaw = await AsyncStorage.getItem(routineKey);
      let isRoutineCompleted = false;
      let completedRoutineTitle: string | undefined = undefined;

      const parsedRoutine = safeParseJson<{ completed?: boolean; title?: string } | null>(routineRaw, null);
      if (parsedRoutine) {
        isRoutineCompleted = !!parsedRoutine.completed;
        completedRoutineTitle = parsedRoutine.title;
      }

      if (!isRoutineCompleted) {
        const circuitLogs = useProgressStore.getState().circuitLogs;
        const todayCircuit = circuitLogs.find((c) => {
          if (c.type === 'quest') return false;
          const cKey = c.dateKey || normalizeToDateKey(c.date);
          return cKey === todayKey;
        });
        if (todayCircuit) {
          isRoutineCompleted = true;
          completedRoutineTitle = todayCircuit.title;
        }
      }

      const advancedKey = `@fitrise_streak_advanced_${uid}_${todayKey}`;
      const advancedRaw = await AsyncStorage.getItem(advancedKey);
      const normalizedLastActive = normalizeToDateKey(currentUser?.lastActiveDate);
      const isStreakAdvancedToday = advancedRaw === 'true' || normalizedLastActive === todayKey;

      const isFullDayCompleted = areQuestsCompleted && isRoutineCompleted;
      const shieldsAvailable = await StreakShieldService.getShieldCount(uid);
      const workoutDays = currentUser?.workoutDays || [1, 2, 3, 4, 5];
      const todayDayOfWeek = new Date().getDay();
      const isRestDay = !workoutDays.includes(todayDayOfWeek);

      return {
        dateKey: todayKey,
        areQuestsCompleted,
        questsCompletedCount,
        isRoutineCompleted,
        completedRoutineTitle,
        isFullDayCompleted,
        isStreakAdvancedToday,
        currentStreak,
        shieldsAvailable,
        isRestDay,
        restDayLabel: isRestDay ? 'Descanso Táctico (Racha Protegida 🛡️)' : undefined,
      };
    } catch (err) {
      console.warn('Error leyendo estado diario de racha:', err);
      return {
        dateKey: todayKey,
        areQuestsCompleted: false,
        questsCompletedCount: 0,
        isRoutineCompleted: false,
        isFullDayCompleted: false,
        isStreakAdvancedToday: false,
        currentStreak,
        shieldsAvailable: 1,
        isRestDay: false,
      };
    }
  }

  recordRoutineCompleted(
    uid: string,
    title: string,
    xpReward: number,
    logType: 'plan' | 'dungeon' = 'plan'
  ): Promise<StreakAdvanceResult> {
    return enqueueStreakOp(async () => {
      const todayKey = getLocalDateKey();
      const routineKey = `@fitrise_routine_completed_${uid}_${todayKey}`;

      await AsyncStorage.setItem(
        routineKey,
        JSON.stringify({
          completed: true,
          title,
          timestamp: Date.now(),
        })
      );

      await useProgressStore.getState().logCircuit(title, logType, xpReward, uid);
      const currentUser = useUserStore.getState().user;
      if (currentUser) {
        await useUserStore.getState().updateProfile({
          workoutsCompleted: (currentUser.workoutsCompleted || 0) + 1,
        });
      }

      return this._evaluateAndAdvanceStreakInternal(uid);
    });
  }

  recordQuestsCompleted(uid: string): Promise<StreakAdvanceResult> {
    return enqueueStreakOp(async () => {
      await useProgressStore.getState().recordDailyQuestsCompleted(uid);
      return this._evaluateAndAdvanceStreakInternal(uid);
    });
  }

  evaluateAndAdvanceStreak(uid: string): Promise<StreakAdvanceResult> {
    return enqueueStreakOp(() => this._evaluateAndAdvanceStreakInternal(uid));
  }

  private async _evaluateAndAdvanceStreakInternal(uid: string): Promise<StreakAdvanceResult> {
    const todayKey = getLocalDateKey();
    const yesterdayKey = getYesterdayDateKey();
    const status = await this.getDailyStatus(uid);

    if (!status.areQuestsCompleted) {
      return {
        advanced: false,
        newStreak: status.currentStreak,
        alreadyAdvancedToday: false,
        missing: 'quests',
        isFullDayCompleted: false,
      };
    }

    if (!status.isRoutineCompleted) {
      return {
        advanced: false,
        newStreak: status.currentStreak,
        alreadyAdvancedToday: false,
        missing: 'routine',
        isFullDayCompleted: false,
      };
    }

    const advancedKey = `@fitrise_streak_advanced_${uid}_${todayKey}`;
    const alreadyAdvanced = (await AsyncStorage.getItem(advancedKey)) === 'true';

    const currentUser = useUserStore.getState().user;
    if (!currentUser) {
      return {
        advanced: false,
        newStreak: 0,
        alreadyAdvancedToday: false,
        isFullDayCompleted: true,
      };
    }

    const lastActive = normalizeToDateKey(currentUser.lastActiveDate);

    if (alreadyAdvanced || lastActive === todayKey) {
      return {
        advanced: false,
        newStreak: currentUser.streak,
        alreadyAdvancedToday: true,
        isFullDayCompleted: true,
      };
    }

    const workoutDays = currentUser.workoutDays || [1, 2, 3, 4, 5];
    const lastRequiredKey = getLastRequiredWorkoutDateKey(workoutDays, new Date());
    let newStreak = 1;

    if (
      lastActive === yesterdayKey ||
      lastActive === lastRequiredKey ||
      isDateKeyRecentOrAfter(lastActive, lastRequiredKey)
    ) {
      newStreak = (currentUser.streak || 0) + 1;
    } else if (currentUser.streak === 0) {
      newStreak = 1;
    } else {
      newStreak = Math.max(currentUser.streak, 1);
    }

    await useUserStore.getState().updateProfile({
      streak: newStreak,
      lastActiveDate: todayKey,
    });

    await AsyncStorage.setItem(advancedKey, 'true');

    if (newStreak % 7 === 0) {
      await StreakShieldService.awardShield(uid, 1);
    }

    const penaltyStore = usePenaltyStore.getState();
    if (penaltyStore.isPenaltyActive) {
      await penaltyStore.resolvePenalty(uid);
    }

    SoundEffects.playLevelUp();
    Haptics.triumph();

    return {
      advanced: true,
      newStreak,
      alreadyAdvancedToday: false,
      isFullDayCompleted: true,
    };
  }

  validateStreakOnAppLaunch(uid: string): Promise<void> {
    return enqueueStreakOp(async () => {
      const todayKey = getLocalDateKey();
      const yesterdayKey = getYesterdayDateKey();
      const currentUser = useUserStore.getState().user;

      if (!currentUser || currentUser.streak <= 0) return;

      const workoutDays = currentUser.workoutDays || [1, 2, 3, 4, 5];
      const todayDayOfWeek = new Date().getDay();
      const isTodayRestDay = !workoutDays.includes(todayDayOfWeek);
      const lastRequiredKey = getLastRequiredWorkoutDateKey(workoutDays, new Date());

      const lastActive = normalizeToDateKey(currentUser.lastActiveDate);

      // Migrar formatos heredados silenciosamente si difieren del formato YYYY-MM-DD
      if (lastActive && lastActive !== currentUser.lastActiveDate) {
        await useUserStore.getState().updateProfile({ lastActiveDate: lastActive });
      }

      const isActiveRecently =
        lastActive === todayKey ||
        lastActive === yesterdayKey ||
        lastActive === lastRequiredKey ||
        isDateKeyRecentOrAfter(lastActive, lastRequiredKey);

      if (isActiveRecently) return;

      if (isTodayRestDay && isDateKeyRecentOrAfter(lastActive, lastRequiredKey)) {
        return;
      }

      const shieldConsumed = await StreakShieldService.consumeShield(uid, todayKey);
      if (shieldConsumed) {
        await useUserStore.getState().updateProfile({
          lastActiveDate: yesterdayKey,
        });
        return;
      }

      const penaltyStore = usePenaltyStore.getState();
      const isPenaltyActive = await penaltyStore.checkAndTriggerPenalty(
        uid,
        lastActive || '',
        currentUser.streak
      );

      if (!isPenaltyActive && penaltyStore.isLoaded) {
        await useUserStore.getState().updateProfile({
          streak: 0,
        });
      }
    });
  }
}

export const StreakEngine = new StreakEngineService();
