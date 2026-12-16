import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserStore } from './userStore';
import { getLocalDateKey, safeParseJson } from '../services/dateUtils';

export interface WeightLog {
  id: string;
  date: string; // ISO string
  dateLabel: string;
  weight: number;
  change?: number;
}

export interface CircuitLog {
  id: string;
  date: string; // ISO string
  dateKey?: string; // local YYYY-MM-DD
  title: string;
  type: 'plan' | 'dungeon' | 'quest';
  xpReward: number;
}

export interface WeekDayStatus {
  dayName: string;
  dateKey: string;
  completed: boolean;
  isToday: boolean;
}

interface ProgressStore {
  weightLogs: WeightLog[];
  circuitLogs: CircuitLog[];
  completedQuestDays: string[];
  lastCheckinTimestamp: number | null;
  isLoaded: boolean;

  loadProgress: (uid: string) => Promise<void>;
  logWeight: (weight: number, uid: string) => Promise<{ change: number; isFirst: boolean }>;
  logCircuit: (title: string, type: 'plan' | 'dungeon' | 'quest', xpReward: number, uid: string) => Promise<void>;
  recordDailyQuestsCompleted: (uid: string) => Promise<void>;
  isWeeklyCheckinDue: () => boolean;
  getWeeklyCircuitsCount: () => number;
  getWeeklyQuestDaysCount: () => number;
  getWeeklyDaysBreakdown: () => WeekDayStatus[];
  resetProgress: (uid?: string) => Promise<void>;
}

export function getTodayKey(): string {
  return getLocalDateKey();
}

export function getStartOfWeekTimestamp(): number {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.getFullYear(), now.getMonth(), diff);
  monday.setHours(0, 0, 0, 0);
  return monday.getTime();
}

let progressWriteQueue: Promise<unknown> = Promise.resolve();
function enqueueProgressPersist(uid: string, getState: () => ProgressStore): Promise<void> {
  const next = progressWriteQueue.then(async () => {
    try {
      const current = getState();
      await AsyncStorage.setItem(
        `@fitrise_progress_${uid}`,
        JSON.stringify({
          weightLogs: current.weightLogs,
          circuitLogs: current.circuitLogs,
          completedQuestDays: current.completedQuestDays,
          lastCheckinTimestamp: current.lastCheckinTimestamp,
        })
      );
    } catch (err) {
      console.warn('Error persisting progress data:', err);
    }
  });
  progressWriteQueue = next.catch(() => {});
  return next;
}

export const useProgressStore = create<ProgressStore>((set, get) => ({
  weightLogs: [],
  circuitLogs: [],
  completedQuestDays: [],
  lastCheckinTimestamp: null,
  isLoaded: false,

  loadProgress: async (uid: string) => {
    try {
      const storageKey = `@fitrise_progress_${uid}`;
      const raw = await AsyncStorage.getItem(storageKey);
      const data = safeParseJson<Record<string, any> | null>(
        raw,
        null,
        (val): val is Record<string, any> => typeof val === 'object' && val !== null
      );
      if (data) {
        set({
          weightLogs: Array.isArray(data.weightLogs) ? data.weightLogs : [],
          circuitLogs: Array.isArray(data.circuitLogs) ? data.circuitLogs : [],
          completedQuestDays: Array.isArray(data.completedQuestDays) ? data.completedQuestDays : [],
          lastCheckinTimestamp: typeof data.lastCheckinTimestamp === 'number' ? data.lastCheckinTimestamp : null,
          isLoaded: true,
        });
      } else {
        const user = useUserStore.getState().user;
        const initialLogs: WeightLog[] = user?.weight
          ? [
              {
                id: 'log_init',
                date: new Date().toISOString(),
                dateLabel: 'Inicial',
                weight: user.weight,
                change: 0,
              },
            ]
          : [];

        set({
          weightLogs: initialLogs,
          circuitLogs: [],
          completedQuestDays: [],
          lastCheckinTimestamp: Date.now(),
          isLoaded: true,
        });
      }
    } catch (err) {
      console.warn('Error loading progress data:', err);
      set({ isLoaded: true });
    }
  },

  logWeight: async (newWeight: number, uid: string) => {
    const now = new Date();
    const dateLabel = now.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    const nowTimestamp = now.getTime();

    let change = 0;
    let isFirst = false;

    set((state) => {
      const currentLogs = state.weightLogs;
      const prevWeight = currentLogs.length > 0 ? currentLogs[0].weight : newWeight;
      change = Number((newWeight - prevWeight).toFixed(1));
      isFirst = currentLogs.length === 0;

      const newLog: WeightLog = {
        id: `w_${nowTimestamp}_${Math.random().toString(36).slice(2, 6)}`,
        date: now.toISOString(),
        dateLabel,
        weight: newWeight,
        change,
      };
      return {
        weightLogs: [newLog, ...currentLogs],
        lastCheckinTimestamp: nowTimestamp,
      };
    });

    await useUserStore.getState().updateProfile({ weight: newWeight });
    if (!isFirst) {
      await useUserStore.getState().addXP(50, 'discipline');
    }

    await enqueueProgressPersist(uid, get);
    return { change, isFirst };
  },

  logCircuit: async (title: string, type: 'plan' | 'dungeon' | 'quest', xpReward: number, uid: string) => {
    const now = new Date();
    const newCircuit: CircuitLog = {
      id: `c_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
      date: now.toISOString(),
      dateKey: getLocalDateKey(now),
      title,
      type,
      xpReward,
    };

    set((state) => ({
      circuitLogs: [newCircuit, ...state.circuitLogs],
    }));

    await enqueueProgressPersist(uid, get);
  },

  recordDailyQuestsCompleted: async (uid: string) => {
    const today = getLocalDateKey();
    let changed = false;

    set((state) => {
      if (state.completedQuestDays.includes(today)) return state;
      changed = true;
      return { completedQuestDays: [...state.completedQuestDays, today] };
    });

    if (changed) {
      await enqueueProgressPersist(uid, get);
    }
  },

  isWeeklyCheckinDue: () => {
    const { lastCheckinTimestamp } = get();
    if (!lastCheckinTimestamp) return false;
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return Date.now() - lastCheckinTimestamp >= sevenDaysMs;
  },

  getWeeklyCircuitsCount: () => {
    const { circuitLogs } = get();
    const mondayTs = getStartOfWeekTimestamp();
    return circuitLogs.filter((c) => c.type !== 'quest' && new Date(c.date).getTime() >= mondayTs).length;
  },

  getWeeklyQuestDaysCount: () => {
    const breakdown = get().getWeeklyDaysBreakdown();
    return breakdown.filter((b) => b.completed).length;
  },

  getWeeklyDaysBreakdown: () => {
    const { completedQuestDays } = get();
    const now = new Date();
    const day = now.getDay();
    const diffToMonday = now.getDate() - day + (day === 0 ? -6 : 1);

    const dayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const todayKey = getLocalDateKey(now);

    return dayLabels.map((dayName, index) => {
      const d = new Date(now.getFullYear(), now.getMonth(), diffToMonday + index);
      const dateKey = getLocalDateKey(d);
      return {
        dayName,
        dateKey,
        completed: completedQuestDays.includes(dateKey),
        isToday: dateKey === todayKey,
      };
    });
  },

  resetProgress: async (uid?: string) => {
    set({
      weightLogs: [],
      circuitLogs: [],
      completedQuestDays: [],
      lastCheckinTimestamp: null,
      isLoaded: false,
    });
    if (uid) {
      try {
        await AsyncStorage.removeItem(`@fitrise_progress_${uid}`);
      } catch (err) {
        console.warn('Error clearing progress storage:', err);
      }
    }
  },
}));
