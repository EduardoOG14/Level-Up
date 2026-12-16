import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserStore } from './userStore';
import { Haptics } from '../services/haptics';
import { SoundEffects } from '../services/soundEffects';
import {
  getLocalDateKey,
  getYesterdayDateKey,
  normalizeToDateKey,
} from '../services/dateUtils';

interface PenaltyStore {
  isPenaltyActive: boolean;
  penaltyDateKey: string;
  isLoaded: boolean;
  checkAndTriggerPenalty: (uid: string, lastActiveDate: string, streak: number) => Promise<boolean>;
  resolvePenalty: (uid: string) => Promise<void>;
  activateManualPenaltyForToday: (uid: string) => Promise<void>;
  resetPenaltyState: () => void;
}

export const usePenaltyStore = create<PenaltyStore>((set) => ({
  isPenaltyActive: false,
  penaltyDateKey: '',
  isLoaded: false,

  checkAndTriggerPenalty: async (uid, lastActiveDate, streak) => {
    const todayKey = getLocalDateKey();
    const yesterdayKey = getYesterdayDateKey();
    const penaltyStorageKey = `@fitrise_penalty_${uid}_${todayKey}`;

    try {
      const stored = await AsyncStorage.getItem(penaltyStorageKey);
      if (stored === 'active') {
        set({ isPenaltyActive: true, penaltyDateKey: todayKey, isLoaded: true });
        return true;
      } else if (stored === 'resolved') {
        set({ isPenaltyActive: false, penaltyDateKey: todayKey, isLoaded: true });
        return false;
      }

      const normalizedLast = normalizeToDateKey(lastActiveDate);
      const missedDay =
        !!normalizedLast &&
        normalizedLast !== todayKey &&
        normalizedLast !== yesterdayKey;

      if (missedDay && streak > 0) {
        await AsyncStorage.setItem(penaltyStorageKey, 'active');
        set({ isPenaltyActive: true, penaltyDateKey: todayKey, isLoaded: true });
        SoundEffects.playAlert();
        Haptics.heavy();
        return true;
      }

      set({ isPenaltyActive: false, penaltyDateKey: todayKey, isLoaded: true });
      return false;
    } catch {
      set({ isPenaltyActive: false, isLoaded: true });
      return false;
    }
  },

  resolvePenalty: async (uid) => {
    const todayKey = getLocalDateKey();
    const penaltyStorageKey = `@fitrise_penalty_${uid}_${todayKey}`;

    try {
      await AsyncStorage.setItem(penaltyStorageKey, 'resolved');
      set({ isPenaltyActive: false, penaltyDateKey: todayKey });

      const currentUser = useUserStore.getState().user;
      if (currentUser) {
        await useUserStore.getState().updateProfile({
          streak: Math.max(currentUser.streak, 1),
          lastActiveDate: todayKey,
        });
      }

      SoundEffects.playLevelUp();
      Haptics.triumph();
    } catch (err) {
      console.warn('Error resolviendo zona de castigo:', err);
    }
  },

  activateManualPenaltyForToday: async (uid) => {
    const todayKey = getLocalDateKey();
    const penaltyStorageKey = `@fitrise_penalty_${uid}_${todayKey}`;
    await AsyncStorage.setItem(penaltyStorageKey, 'active');
    set({ isPenaltyActive: true, penaltyDateKey: todayKey });
    SoundEffects.playAlert();
    Haptics.heavy();
  },

  resetPenaltyState: () => {
    set({ isPenaltyActive: false, penaltyDateKey: '', isLoaded: false });
  },
}));
