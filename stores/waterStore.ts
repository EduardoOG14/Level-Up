import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserStore } from './userStore';
import { Haptics } from '../services/haptics';
import { getLocalDateKey, safeParseJson } from '../services/dateUtils';

export const TARGET_WATER_CUPS = 8;
export const ML_PER_CUP = 250;

export function getClinicalWaterTargetMl(weight?: number): number {
  const w = Math.max(weight || 70, 40);
  return Math.max(Math.round((w * 35) / 250) * 250, 1750);
}

export function getClinicalWaterTargetCups(weight?: number): number {
  return Math.max(Math.round(getClinicalWaterTargetMl(weight) / ML_PER_CUP), 7);
}

export const getTodayDateKey = (): string => getLocalDateKey();

interface WaterStore {
  cupsDrank: number;
  currentMl: number;
  targetMl: number;
  completedToday: boolean;
  bonusClaimed: boolean;
  lastDrinkTimestamp: number | null;
  loadedDateKey: string;
  isLoaded: boolean;

  loadTodayWater: (uid: string) => Promise<void>;
  drinkCup: (uid: string) => Promise<{ isFull: boolean }>;
  drinkCups: (uid: string, cupsCount: number) => Promise<{ isFull: boolean }>;
  undoCup: (uid: string) => Promise<void>;
  resetWater: () => void;
  isWaterFullToday: () => boolean;
}

export const useWaterStore = create<WaterStore>((set, get) => ({
  cupsDrank: 0,
  currentMl: 0,
  targetMl: TARGET_WATER_CUPS * ML_PER_CUP,
  completedToday: false,
  bonusClaimed: false,
  lastDrinkTimestamp: null,
  loadedDateKey: '',
  isLoaded: false,

  loadTodayWater: async (uid: string) => {
    try {
      const todayKey = getLocalDateKey();
      const storageKey = `@fitrise_water_${todayKey}_${uid}`;
      const userWeight = useUserStore.getState().user?.weight;
      const targetCups = getClinicalWaterTargetCups(userWeight);
      const targetMl = targetCups * ML_PER_CUP;

      const raw = await AsyncStorage.getItem(storageKey);
      const data = safeParseJson<{ cupsDrank?: number; bonusClaimed?: boolean; lastDrinkTimestamp?: number } | null>(
        raw,
        null,
        (v): v is Record<string, any> => typeof v === 'object' && v !== null
      );

      if (data) {
        const count = Number.isFinite(Number(data.cupsDrank)) ? Math.max(0, Number(data.cupsDrank)) : 0;
        set({
          cupsDrank: count,
          currentMl: count * ML_PER_CUP,
          targetMl,
          completedToday: count >= targetCups,
          bonusClaimed: !!data.bonusClaimed,
          lastDrinkTimestamp: data.lastDrinkTimestamp || null,
          loadedDateKey: todayKey,
          isLoaded: true,
        });
      } else {
        set({
          cupsDrank: 0,
          currentMl: 0,
          targetMl,
          completedToday: false,
          bonusClaimed: false,
          lastDrinkTimestamp: null,
          loadedDateKey: todayKey,
          isLoaded: true,
        });
      }
    } catch (err) {
      console.warn('Error loading water tracker:', err);
      set({ isLoaded: true });
    }
  },

  drinkCup: async (uid: string) => {
    return get().drinkCups(uid, 1);
  },

  drinkCups: async (uid: string, cupsCount: number) => {
    const todayKey = getLocalDateKey();
    if (get().loadedDateKey && get().loadedDateKey !== todayKey) {
      await get().loadTodayWater(uid);
    }

    const { cupsDrank, targetMl, bonusClaimed } = get();
    const targetCups = Math.max(Math.round(targetMl / ML_PER_CUP), 7);
    if (cupsDrank >= targetCups) {
      return { isFull: true };
    }

    const addition = Math.max(cupsCount, 1);
    const newCount = Math.min(cupsDrank + addition, targetCups);
    const actualAdded = newCount - cupsDrank;
    if (actualAdded <= 0) return { isFull: true };

    const isNowFull = newCount >= targetCups;
    const nowTimestamp = Date.now();
    const shouldClaimBonus = isNowFull && !bonusClaimed;
    const nextBonusClaimed = bonusClaimed || shouldClaimBonus;

    set({
      cupsDrank: newCount,
      currentMl: newCount * ML_PER_CUP,
      targetMl,
      completedToday: isNowFull,
      bonusClaimed: nextBonusClaimed,
      lastDrinkTimestamp: nowTimestamp,
      loadedDateKey: todayKey,
    });

    await useUserStore.getState().addXP(actualAdded * 10, 'vitality');
    if (shouldClaimBonus) {
      await useUserStore.getState().addXP(50, 'vitality');
      Haptics.success();
    } else {
      Haptics.light();
    }

    try {
      await AsyncStorage.setItem(
        `@fitrise_water_${todayKey}_${uid}`,
        JSON.stringify({
          cupsDrank: newCount,
          bonusClaimed: nextBonusClaimed,
          lastDrinkTimestamp: nowTimestamp,
        })
      );
    } catch (e) {
      console.warn('Error persisting water intake:', e);
    }

    return { isFull: isNowFull };
  },

  undoCup: async (uid: string) => {
    const todayKey = getLocalDateKey();
    if (get().loadedDateKey && get().loadedDateKey !== todayKey) {
      await get().loadTodayWater(uid);
    }

    const { cupsDrank, targetMl, bonusClaimed } = get();
    if (cupsDrank <= 0) return;

    const targetCups = Math.max(Math.round(targetMl / ML_PER_CUP), 7);
    const newCount = cupsDrank - 1;
    const isStillFull = newCount >= targetCups;
    const lostBonus = bonusClaimed && !isStillFull;
    const nextBonusClaimed = bonusClaimed && !lostBonus;

    set({
      cupsDrank: newCount,
      currentMl: newCount * ML_PER_CUP,
      targetMl,
      completedToday: isStillFull,
      bonusClaimed: nextBonusClaimed,
      loadedDateKey: todayKey,
    });
    Haptics.light();

    // Revertir exactamente la XP otorgada por el vaso (y el bono si cayó bajo la meta)
    await useUserStore.getState().addXP(lostBonus ? -60 : -10, 'vitality', true, lostBonus ? 2 : 1);

    try {
      await AsyncStorage.setItem(
        `@fitrise_water_${todayKey}_${uid}`,
        JSON.stringify({
          cupsDrank: newCount,
          bonusClaimed: nextBonusClaimed,
          lastDrinkTimestamp: get().lastDrinkTimestamp,
        })
      );
    } catch {}
  },

  resetWater: () => {
    set({
      cupsDrank: 0,
      currentMl: 0,
      completedToday: false,
      bonusClaimed: false,
      lastDrinkTimestamp: null,
      loadedDateKey: '',
      isLoaded: false,
    });
  },

  isWaterFullToday: () => get().completedToday,
}));
