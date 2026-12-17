import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Haptics } from '../services/haptics';
import { getLocalDateKey, safeParseJson } from '../services/dateUtils';

export interface ExerciseSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  timestamp: number;
  completed: boolean;
}

export interface ExerciseHistoryRecord {
  exerciseId: string;
  exerciseName?: string;
  lastWeightKg: number;
  lastReps: number;
  bestWeightKg: number;
  bestReps: number;
  history: {
    date: string;
    sets: ExerciseSetLog[];
  }[];
}

interface LogbookStore {
  logsByExercise: Record<string, ExerciseHistoryRecord>;
  isLoaded: boolean;
  initialize: (uid: string) => Promise<void>;
  getLastSession: (exerciseId: string) => { weightKg: number; reps: number } | null;
  saveSetLog: (
    exerciseId: string,
    setNumber: number,
    weightKg: number,
    reps: number,
    uid: string,
    exerciseName?: string
  ) => Promise<void>;
  getExerciseStats: (exerciseId: string) => ExerciseHistoryRecord | undefined;
  resetLogbook: (uid?: string) => Promise<void>;
}

const STORAGE_KEY = (uid: string) => `@fitrise_exercise_logbook_${uid}`;

export const useLogbookStore = create<LogbookStore>((set, get) => ({
  logsByExercise: {},
  isLoaded: false,

  initialize: async (uid: string) => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY(uid));
      const parsed = safeParseJson<Record<string, ExerciseHistoryRecord>>(
        raw,
        {},
        (v): v is Record<string, ExerciseHistoryRecord> => typeof v === 'object' && v !== null && !Array.isArray(v)
      );
      set({ logsByExercise: parsed, isLoaded: true });
    } catch (e) {
      console.warn('Error inicializando LogbookStore:', e);
      set({ isLoaded: true });
    }
  },

  getLastSession: (exerciseId: string) => {
    const record = get().logsByExercise[exerciseId];
    if (!record) return null;
    return {
      weightKg: record.lastWeightKg || 0,
      reps: record.lastReps || 0,
    };
  },

  saveSetLog: async (
    exerciseId: string,
    setNumber: number,
    weightKg: number,
    reps: number,
    uid: string,
    exerciseName?: string
  ) => {
    const { logsByExercise } = get();
    const existing = logsByExercise[exerciseId] || {
      exerciseId,
      exerciseName,
      lastWeightKg: 0,
      lastReps: 0,
      bestWeightKg: 0,
      bestReps: 0,
      history: [],
    };

    const todayStr = getLocalDateKey();
    const updatedHistory = [...existing.history];
    const existingDayIdx = updatedHistory.findIndex((h) => h.date === todayStr);
    let todayEntry =
      existingDayIdx >= 0
        ? { ...updatedHistory[existingDayIdx], sets: [...updatedHistory[existingDayIdx].sets] }
        : { date: todayStr, sets: [] as ExerciseSetLog[] };

    if (existingDayIdx >= 0) {
      updatedHistory[existingDayIdx] = todayEntry;
    } else {
      updatedHistory.unshift(todayEntry);
    }

    // Actualizar o agregar el set
    const setIndex = todayEntry.sets.findIndex((s) => s.setNumber === setNumber);
    const setLog: ExerciseSetLog = {
      setNumber,
      weightKg,
      reps,
      timestamp: Date.now(),
      completed: true,
    };

    if (setIndex >= 0) {
      todayEntry.sets[setIndex] = setLog;
    } else {
      todayEntry.sets.push(setLog);
    }

    const newRecord: ExerciseHistoryRecord = {
      exerciseId,
      exerciseName: exerciseName || existing.exerciseName,
      lastWeightKg: weightKg,
      lastReps: reps,
      bestWeightKg: Math.max(existing.bestWeightKg, weightKg),
      bestReps: Math.max(existing.bestReps, reps),
      history: updatedHistory.slice(0, 30), // conservar 30 sesiones
    };

    const updatedMap = {
      ...logsByExercise,
      [exerciseId]: newRecord,
    };

    set({ logsByExercise: updatedMap });
    Haptics.light();

    try {
      await AsyncStorage.setItem(STORAGE_KEY(uid), JSON.stringify(updatedMap));
    } catch (e) {
      console.warn('Error guardando en LogbookStore:', e);
    }
  },

  getExerciseStats: (exerciseId: string) => {
    return get().logsByExercise[exerciseId];
  },

  resetLogbook: async (uid?: string) => {
    set({ logsByExercise: {}, isLoaded: false });
    if (uid) {
      try {
        await AsyncStorage.removeItem(STORAGE_KEY(uid));
      } catch {}
    }
  },
}));
