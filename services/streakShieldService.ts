import AsyncStorage from '@react-native-async-storage/async-storage';
import { Haptics } from './haptics';

const SHIELD_STORAGE_PREFIX = '@fitrise_streak_shields_';
const SHIELD_ACTIVATED_TODAY_PREFIX = '@fitrise_shield_activated_today_';
const CHEST_PROGRESS_PREFIX = '@fitrise_chest_shield_progress_';
const DAILY_CHEST_CLAIMED_PREFIX = '@fitrise_daily_chest_';
const MAX_SHIELDS = 3;
const CHEST_CLAIMS_FOR_SHIELD = 7;

// Cola secuencial para evitar carreras read-modify-write en AsyncStorage
let shieldQueue: Promise<unknown> = Promise.resolve();
function enqueueShieldOp<T>(op: () => Promise<T>): Promise<T> {
  const next = shieldQueue.then(op, op);
  shieldQueue = next.catch(() => {});
  return next;
}

export class StreakShieldService {
  static async getShieldCount(uid: string): Promise<number> {
    try {
      const key = `${SHIELD_STORAGE_PREFIX}${uid}`;
      const raw = await AsyncStorage.getItem(key);
      if (raw === null) {
        await AsyncStorage.setItem(key, '1');
        return 1;
      }
      const parsed = Number.parseInt(raw, 10);
      return Number.isFinite(parsed) ? Math.max(0, Math.min(MAX_SHIELDS, parsed)) : 1;
    } catch {
      return 1;
    }
  }

  static awardShield(uid: string, count: number = 1): Promise<number> {
    return enqueueShieldOp(async () => {
      try {
        const current = await this.getShieldCount(uid);
        const updated = Math.min(MAX_SHIELDS, current + count);
        const key = `${SHIELD_STORAGE_PREFIX}${uid}`;
        await AsyncStorage.setItem(key, String(updated));
        return updated;
      } catch {
        return 1;
      }
    });
  }

  static consumeShield(uid: string, dateKey: string): Promise<boolean> {
    return enqueueShieldOp(async () => {
      try {
        const current = await this.getShieldCount(uid);
        if (current <= 0) return false;

        const updated = current - 1;
        const key = `${SHIELD_STORAGE_PREFIX}${uid}`;
        const activatedKey = `${SHIELD_ACTIVATED_TODAY_PREFIX}${uid}_${dateKey}`;

        await Promise.all([
          AsyncStorage.setItem(key, String(updated)),
          AsyncStorage.setItem(activatedKey, 'true'),
        ]);

        Haptics.triumph();
        return true;
      } catch {
        return false;
      }
    });
  }

  static async wasShieldActivatedToday(uid: string, dateKey: string): Promise<boolean> {
    try {
      const activatedKey = `${SHIELD_ACTIVATED_TODAY_PREFIX}${uid}_${dateKey}`;
      const val = await AsyncStorage.getItem(activatedKey);
      return val === 'true';
    } catch {
      return false;
    }
  }

  static async hasClaimedChestToday(uid: string, dateKey: string): Promise<boolean> {
    try {
      const val = await AsyncStorage.getItem(`${DAILY_CHEST_CLAIMED_PREFIX}${uid}_${dateKey}`);
      return val === 'claimed';
    } catch {
      return false;
    }
  }

  static async markChestClaimedToday(uid: string, dateKey: string): Promise<void> {
    try {
      await AsyncStorage.setItem(`${DAILY_CHEST_CLAIMED_PREFIX}${uid}_${dateKey}`, 'claimed');
    } catch {}
  }

  static async getChestShieldProgress(uid: string): Promise<{ claims: number; goal: number; shields: number }> {
    try {
      const [rawClaims, shields] = await Promise.all([
        AsyncStorage.getItem(`${CHEST_PROGRESS_PREFIX}${uid}`),
        this.getShieldCount(uid),
      ]);
      const parsed = Number.parseInt(rawClaims || '0', 10);
      const claims = Number.isFinite(parsed) ? Math.max(0, Math.min(CHEST_CLAIMS_FOR_SHIELD - 1, parsed)) : 0;
      return { claims, goal: CHEST_CLAIMS_FOR_SHIELD, shields };
    } catch {
      return { claims: 0, goal: CHEST_CLAIMS_FOR_SHIELD, shields: 1 };
    }
  }

  static recordDailyChestClaim(uid: string, dateKey?: string): Promise<{
    claims: number;
    goal: number;
    shieldAwarded: boolean;
    shieldsTotal: number;
    alreadyClaimedToday?: boolean;
  }> {
    return enqueueShieldOp(async () => {
      try {
        if (dateKey) {
          const already = await this.hasClaimedChestToday(uid, dateKey);
          if (already) {
            const current = await this.getChestShieldProgress(uid);
            return {
              claims: current.claims,
              goal: CHEST_CLAIMS_FOR_SHIELD,
              shieldAwarded: false,
              shieldsTotal: current.shields,
              alreadyClaimedToday: true,
            };
          }
          await this.markChestClaimedToday(uid, dateKey);
        }

        const { claims: currentClaims, shields: currentShields } = await this.getChestShieldProgress(uid);
        const next = currentClaims + 1;

        if (next >= CHEST_CLAIMS_FOR_SHIELD) {
          const canAdd = currentShields < MAX_SHIELDS;
          const updatedShields = canAdd ? Math.min(MAX_SHIELDS, currentShields + 1) : currentShields;
          if (canAdd) {
            await AsyncStorage.setItem(`${SHIELD_STORAGE_PREFIX}${uid}`, String(updatedShields));
          }
          await AsyncStorage.setItem(`${CHEST_PROGRESS_PREFIX}${uid}`, '0');
          return {
            claims: 0,
            goal: CHEST_CLAIMS_FOR_SHIELD,
            shieldAwarded: canAdd,
            shieldsTotal: updatedShields,
          };
        }

        await AsyncStorage.setItem(`${CHEST_PROGRESS_PREFIX}${uid}`, String(next));
        return {
          claims: next,
          goal: CHEST_CLAIMS_FOR_SHIELD,
          shieldAwarded: false,
          shieldsTotal: currentShields,
        };
      } catch {
        return { claims: 1, goal: CHEST_CLAIMS_FOR_SHIELD, shieldAwarded: false, shieldsTotal: 1 };
      }
    });
  }

  static async resetShields(uid?: string): Promise<void> {
    if (!uid) return;
    try {
      await Promise.all([
        AsyncStorage.removeItem(`${SHIELD_STORAGE_PREFIX}${uid}`),
        AsyncStorage.removeItem(`${CHEST_PROGRESS_PREFIX}${uid}`),
      ]);
    } catch {}
  }
}
