import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLevelByXP, getRankByXP } from '../constants/ranks';
import { useShadowArmyStore } from './shadowArmyStore';
import { useToastStore } from './toastStore';
import {
  getLocalDateKey,
  getYesterdayDateKey,
  normalizeToDateKey,
  safeParseJson,
} from '../services/dateUtils';

export interface UserStats {
  strength: number;
  agility: number;
  vitality: number;
  discipline: number;
  mind: number;
}

export interface UserProfile {
  uid: string;
  name: string;
  email?: string;
  avatar?: string;
  // Gamification
  totalXP: number;
  level: number;
  rank: string;
  stats: UserStats;
  streak: number;
  lastActiveDate: string;
  // Fitness profile
  goals: string[];
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced';
  equipment: string[];
  age?: number;
  weight?: number;
  height?: number;
  gender?: 'male' | 'female' | 'other';
  kneeFriendly?: boolean; // Modo Protección Articular (Rodillas Seguras / Bajo Impacto)
  injuries?: string[];
  workoutDays?: number[]; // Días de entrenamiento programados (0=Dom, 1=Lun... 6=Sáb; default: [1,2,3,4,5])
  bossCombatLocation?: 'home' | 'gym'; // Ubicación de combate para asalto de fin de semana
  // Progress
  workoutsCompleted: number;
  questsCompleted: number;
  // Dates
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = '@fitrise_local_user';

let userWriteQueue: Promise<unknown> = Promise.resolve();
function enqueueUserWrite(op: () => Promise<void>): Promise<void> {
  const next = userWriteQueue.then(op, op);
  userWriteQueue = next.catch(() => {});
  return next;
}

interface UserStore {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  loadLocalUser: () => Promise<UserProfile | null>;
  addXP: (
    amount: number,
    statKey?: keyof UserStats,
    silent?: boolean,
    exactStatRevert?: number
  ) => Promise<{ xpApplied: number; statApplied: number }>;
  updateStreak: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  resetUser: () => Promise<void>;
}

export const DEFAULT_STATS: UserStats = {
  strength: 1,
  agility: 1,
  vitality: 1,
  discipline: 1,
  mind: 1,
};

export const useUserStore = create<UserStore>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  setUser: (user) => {
    set({ user, isAuthenticated: !!user });
    if (user) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(user)).catch(() => {});
    }
  },

  setLoading: (isLoading) => set({ isLoading }),

  resetUser: async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {}
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  loadLocalUser: async () => {
    try {
      set({ isLoading: true });
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const userData = safeParseJson<UserProfile | null>(
        raw,
        null,
        (val): val is UserProfile =>
          typeof val === 'object' && val !== null && typeof (val as UserProfile).uid === 'string'
      );
      if (userData) {
        set({ user: userData, isAuthenticated: true, isLoading: false });
        return userData;
      }
    } catch (e) {
      console.warn('Error cargando usuario local:', e);
    }
    set({ user: null, isAuthenticated: false, isLoading: false });
    return null;
  },

  addXP: async (
    amount: number,
    statKey?: keyof UserStats,
    silent: boolean = false,
    exactStatRevert?: number
  ) => {
    const { user } = get();
    if (!user) return { xpApplied: 0, statApplied: 0 };

    let finalAmount = amount;
    let statGain = amount >= 100 ? 2 : 1;

    if (amount > 0) {
      try {
        const shadowStore = useShadowArmyStore.getState();
        const xpMultiplier = shadowStore.getActiveBuffMultiplier('xp');
        if (xpMultiplier > 1) {
          finalAmount = Math.round(amount * xpMultiplier);
        }
        if (statKey && (statKey === 'strength' || statKey === 'agility' || statKey === 'vitality')) {
          const statMultiplier = shadowStore.getActiveBuffMultiplier(statKey);
          const buffPct = Math.round((statMultiplier - 1) * 100);
          if (buffPct >= 20) {
            statGain += 2;
          } else if (buffPct > 0) {
            statGain += 1;
          }
        }
      } catch {
        // Fallback silencioso si shadowArmyStore aún no inicializó
      }
    }

    const revertAmount = Math.max(0, exactStatRevert ?? (Math.abs(amount) >= 100 ? 2 : 1));
    let actualStatApplied = 0;

    let newUserSnapshot: UserProfile | null = null;
    let prevRank = user.rank;
    let prevLevel = user.level;
    let nextLevel = user.level;
    let nextRankObj = getRankByXP(user.totalXP);

    set((state) => {
      const latest = state.user;
      if (!latest) return state;
      prevRank = latest.rank;
      prevLevel = latest.level;

      const newXP = Math.max(0, latest.totalXP + finalAmount);
      nextLevel = getLevelByXP(newXP);
      nextRankObj = getRankByXP(newXP);

      const updatedStats = { ...latest.stats };
      if (statKey) {
        if (amount > 0) {
          const prevVal = updatedStats[statKey] || 1;
          updatedStats[statKey] = Math.min(prevVal + statGain, 999);
          actualStatApplied = updatedStats[statKey] - prevVal;
        } else if (amount < 0) {
          const prevVal = updatedStats[statKey] || 1;
          updatedStats[statKey] = Math.max(1, prevVal - revertAmount);
          actualStatApplied = -(prevVal - updatedStats[statKey]);
        }
      }

      newUserSnapshot = {
        ...latest,
        totalXP: newXP,
        level: nextLevel,
        rank: nextRankObj.key,
        stats: updatedStats,
        updatedAt: new Date().toISOString(),
      };
      return { user: newUserSnapshot };
    });

    if (!silent && finalAmount > 0 && newUserSnapshot) {
      const STAT_LABELS: Record<keyof UserStats, string> = {
        strength: 'Fuerza',
        agility: 'Agilidad',
        vitality: 'Vitalidad',
        discipline: 'Disciplina',
        mind: 'Mente',
      };
      const statText = statKey ? ` · +${statGain} ${STAT_LABELS[statKey]}` : '';
      const toast = useToastStore.getState();
      if (nextRankObj.key !== prevRank) {
        toast.showSystemToast({
          tag: '[ ASCENSO DE RANGO ]',
          title: `¡Has ascendido a ${nextRankObj.name} (${nextRankObj.label})!`,
          subtitle: `+${finalAmount} EXP${statText}`,
          tone: 'gold',
          durationMs: 3600,
        });
      } else if (nextLevel > prevLevel) {
        toast.showSystemToast({
          tag: '[ SUBIDA DE NIVEL ]',
          title: `¡Nivel ${nextLevel} alcanzado!`,
          subtitle: `+${finalAmount} EXP${statText}`,
          tone: 'gold',
          durationMs: 3200,
        });
      } else {
        toast.showSystemToast({
          tag: '[ SISTEMA: RECOMPENSA ]',
          title: `+${finalAmount} EXP${statText}`,
          tone: 'cyan',
          durationMs: 2000,
        });
      }
    }

    if (newUserSnapshot) {
      await enqueueUserWrite(async () => {
        try {
          const latestOnDisk = get().user || newUserSnapshot;
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latestOnDisk));
        } catch (error) {
          console.error('Error guardando XP local:', error);
        }
      });
    }

    return {
      xpApplied: finalAmount > 0 ? finalAmount : amount,
      statApplied: actualStatApplied,
    };
  },

  updateStreak: async () => {
    const todayKey = getLocalDateKey();
    const yesterdayKey = getYesterdayDateKey();

    let changed = false;
    set((state) => {
      const latest = state.user;
      if (!latest) return state;
      const lastActive = normalizeToDateKey(latest.lastActiveDate);
      if (lastActive === todayKey) return state;

      const newStreak = lastActive === yesterdayKey ? latest.streak + 1 : 1;
      changed = true;
      return {
        user: {
          ...latest,
          streak: newStreak,
          lastActiveDate: todayKey,
          updatedAt: new Date().toISOString(),
        },
      };
    });

    if (!changed) return;

    await enqueueUserWrite(async () => {
      try {
        const latest = get().user;
        if (latest) {
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
        }
      } catch (error) {
        console.error('Error guardando racha local:', error);
      }
    });
  },

  updateProfile: async (updates: Partial<UserProfile>) => {
    let changed = false;
    set((state) => {
      const latest = state.user;
      if (!latest) return state;
      changed = true;
      return {
        user: { ...latest, ...updates, updatedAt: new Date().toISOString() },
      };
    });
    if (!changed) return;
    await enqueueUserWrite(async () => {
      try {
        const latest = get().user;
        if (latest) {
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
        }
      } catch (error) {
        console.error('Error actualizando perfil local:', error);
      }
    });
  },
}));

export async function createUserProfile(uid?: string, data?: Partial<UserProfile>): Promise<UserProfile> {
  const finalUid = uid || `hunter_${Date.now()}`;
  const profile: UserProfile = {
    uid: finalUid,
    name: data?.name || 'Cazador',
    email: '',
    totalXP: 0,
    level: 1,
    rank: 'E',
    stats: DEFAULT_STATS,
    streak: 0,
    lastActiveDate: '',
    goals: data?.goals || [],
    fitnessLevel: data?.fitnessLevel || 'beginner',
    equipment: data?.equipment || ['none'],
    age: data?.age,
    weight: data?.weight,
    height: data?.height,
    gender: data?.gender || 'male',
    kneeFriendly:
      data?.kneeFriendly ??
      (getUserBMI(data?.weight, data?.height) >= 27.5 || (data?.weight || 0) >= 90),
    injuries: data?.injuries || [],
    workoutDays: data?.workoutDays || [1, 2, 3, 4, 5],
    bossCombatLocation: data?.bossCombatLocation || 'home',
    workoutsCompleted: 0,
    questsCompleted: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (error) {
    console.warn('Error guardando perfil localmente:', error);
  }

  useUserStore.getState().setUser(profile);
  return profile;
}

/**
 * Calcula el Índice de Masa Corporal (IMC / BMI) de forma clínica
 */
export function getUserBMI(weight?: number, height?: number): number {
  const w = weight || 70;
  const h = (height || 175) / 100;
  if (h <= 0) return 22.8;
  const bmi = w / (h * h);
  return Math.round(bmi * 10) / 10;
}

/**
 * Clasificación clínica del IMC con indicación de riesgo articular
 */
export function getBMICategory(bmi: number): {
  label: string;
  color: string;
  isHighJointRisk: boolean;
  recommendation: string;
} {
  if (bmi < 18.5) {
    return {
      label: 'Bajo Peso',
      color: '#38BDF8',
      isHighJointRisk: false,
      recommendation: 'Prioriza superávit calórico y entrenamiento de hipertrofia para ganar masa muscular magra.',
    };
  }
  if (bmi <= 24.9) {
    return {
      label: 'Normopeso (Óptimo)',
      color: '#10B981',
      isHighJointRisk: false,
      recommendation: 'Rango biométrico saludable. Capacidad para tolerar cargas pliométricas y progresiones estándar.',
    };
  }
  if (bmi <= 29.9) {
    return {
      label: 'Sobrepeso',
      color: '#F59E0B',
      isHighJointRisk: bmi >= 27.5,
      recommendation: 'Mayor compresión en meniscos y cartílago patelar. Se aconseja activar Protección Articular.',
    };
  }
  return {
    label: 'Obesidad (Clase I-II)',
    color: '#EF4444',
    isHighJointRisk: true,
    recommendation: 'Compresión articular crítica. CORTEX activa automáticamente el Protocolo de Cero Impacto en rodillas.',
  };
}

/**
 * Determina si el cazador requiere protección biomecánica en rodillas
 */
export function isUserKneeSensitive(user?: Partial<UserProfile> | null): boolean {
  if (!user) return false;
  if (typeof user.kneeFriendly === 'boolean') return user.kneeFriendly;
  const bmi = getUserBMI(user.weight, user.height);
  if (bmi >= 27.5) return true;
  if ((user.weight || 0) >= 90) return true;
  return false;
}
