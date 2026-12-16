import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../stores/userStore';
import { Haptics } from '../../services/haptics';
import { SoundEffects } from '../../services/soundEffects';
import { CortexVoice } from '../../services/cortexVoice';
import { StreakShieldService } from '../../services/streakShieldService';
import { getLocalDateKey } from '../../services/dateUtils';
import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { SystemToast } from '../ui/SystemToast';

interface DailyRewardChestModalProps {
  visible: boolean;
  onClose: () => void;
  onClaimed?: () => void;
}

const CORTEX_TACTICAL_QUOTES = [
  'La constancia supera al talento cuando el talento no es constante. Excelente jornada.',
  'Tu ritmo neuronal ha optimizado la síntesis proteica y la resistencia muscular.',
  'El Sistema recompensa únicamente a los cazadores que no fallan en el entrenamiento diario.',
  'Un 1% mejor cada día equivale a una evolución de Rango S en menos de un año.',
  'CORTEX ha registrado este suministro en tu historial táctico de cazador.',
];

export function DailyRewardChestModal({
  visible,
  onClose,
  onClaimed,
}: DailyRewardChestModalProps) {
  const { user, addXP } = useUserStore();
  const [isOpened, setIsOpened] = useState(false);
  const [shieldProgress, setShieldProgress] = useState({ claims: 0, goal: 7, shields: 1 });
  const [shieldAwardedNow, setShieldAwardedNow] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState(CORTEX_TACTICAL_QUOTES[0]);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;
  const claimingRef = useRef(false);

  useEffect(() => {
    if (!visible) return;

    let isMounted = true;
    claimingRef.current = false;
    setShieldAwardedNow(false);
    const quote =
      CORTEX_TACTICAL_QUOTES[Math.floor(Math.random() * CORTEX_TACTICAL_QUOTES.length)];
    setSelectedQuote(quote);

    const uid = user?.uid || 'guest';
    const todayKey = getLocalDateKey();
    setIsLoadingStatus(true);

    Promise.all([
      StreakShieldService.hasClaimedChestToday(uid, todayKey),
      StreakShieldService.getChestShieldProgress(uid),
    ]).then(([alreadyClaimed, progress]) => {
      if (!isMounted) return;
      setIsOpened(alreadyClaimed);
      setShieldProgress(progress);
      setIsLoadingStatus(false);
    });

    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 7,
      tension: 50,
      useNativeDriver: true,
    }).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.4,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    return () => {
      isMounted = false;
      pulse.stop();
    };
  }, [visible, user?.uid]);

  const handleOpenChest = async () => {
    if (isOpened || claimingRef.current || isLoadingStatus) return;
    claimingRef.current = true;

    try {
      const uid = user?.uid || 'guest';
      const todayKey = getLocalDateKey();
      const res = await StreakShieldService.recordDailyChestClaim(uid, todayKey);

      setIsOpened(true);
      setShieldProgress({ claims: res.claims, goal: res.goal, shields: res.shieldsTotal });

      if (res.alreadyClaimedToday) {
        return;
      }

      Haptics.triumph();
      SoundEffects.playLevelUp();
      setShieldAwardedNow(res.shieldAwarded);

      await addXP(50, 'vitality', false);

      CortexVoice.speak(
        res.shieldAwarded
          ? 'Caja de suministros desbloqueada. Recibes cincuenta puntos de experiencia y un Escudo Protector de racha.'
          : 'Caja de suministros desbloqueada. Has recibido cincuenta puntos de experiencia.'
      );

      onClaimed?.();
    } finally {
      claimingRef.current = false;
    }
  };

  if (!visible) return null;

  const progressRatio = Math.min(100, Math.round((shieldProgress.claims / shieldProgress.goal) * 100));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.modalCard, { transform: [{ scale: scaleAnim }] }]}>
          <View style={styles.headerRow}>
            <View style={styles.systemTag}>
              <Text style={styles.systemTagText}>[ SUMINISTROS DEL SISTEMA ]</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={20} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.chestArea}>
            <Animated.View
              style={[
                styles.glowCircle,
                {
                  opacity: glowAnim,
                  transform: [{ scale: isOpened ? 1.35 : 1.05 }],
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleOpenChest}
              disabled={isOpened || isLoadingStatus}
              activeOpacity={0.85}
              style={styles.chestTouch}
            >
              <Text style={styles.chestEmoji}>{isOpened ? '💎' : '🎁'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>
            {isOpened ? '¡Suministro Reclamado Hoy!' : 'Cofre Diario del Cazador'}
          </Text>
          <Text style={styles.subtitle}>
            {isOpened
              ? '+50 EXP y +1 Vitalidad registrados • Vuelve mañana para tu próximo suministro'
              : 'Reclama EXP diario y carga tu Escudo Protector de Racha'}
          </Text>

          <View style={styles.shieldCard}>
            <View style={styles.shieldHeaderRow}>
              <View style={styles.shieldTitleRow}>
                <Ionicons name="shield-checkmark" size={15} color={Colors.brand.gold} />
                <Text style={styles.shieldTitle}>Progreso de Escudo Protector</Text>
              </View>
              <Text style={styles.shieldOwnedBadge}>
                🛡️ {isLoadingStatus ? '...' : `${shieldProgress.shields}/3 activos`}
              </Text>
            </View>

            <View style={styles.shieldTrack}>
              <View
                style={[
                  styles.shieldFill,
                  {
                    width: shieldAwardedNow ? '100%' : `${Math.max(8, progressRatio)}%`,
                    backgroundColor: shieldAwardedNow ? Colors.brand.success : Colors.brand.gold,
                  },
                ]}
              />
            </View>

            <Text style={[styles.shieldSubText, shieldAwardedNow && { color: Colors.brand.success }]}>
              {shieldAwardedNow
                ? '🛡️ ¡Escudo Protector desbloqueado! Salvará tu racha automáticamente si fallas 1 día.'
                : `${shieldProgress.claims}/${shieldProgress.goal} cofres diarios para forjar +1 Escudo Protector`}
            </Text>
          </View>

          {isOpened ? (
            <View style={styles.adviceBox}>
              <View style={styles.adviceHeaderRow}>
                <Ionicons name="sparkles" size={14} color={Colors.brand.primary} />
                <Text style={styles.adviceHeaderLabel}>DIRECTIVA CORTEX</Text>
              </View>
              <Text style={styles.adviceText}>{selectedQuote}</Text>
            </View>
          ) : null}

          {isOpened ? (
            <TouchableOpacity style={styles.actionBtnDone} onPress={onClose} activeOpacity={0.85}>
              <Ionicons name="checkmark-done" size={18} color={Colors.text.inverse} />
              <Text style={styles.actionBtnDoneText}>Continuar</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionBtnOpen, isLoadingStatus && { opacity: 0.7 }]}
              onPress={handleOpenChest}
              disabled={isOpened || isLoadingStatus}
              activeOpacity={0.85}
            >
              <Ionicons name="key-outline" size={18} color={Colors.text.inverse} />
              <Text style={styles.actionBtnOpenText}>Abrir Cofre (+50 EXP)</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
        <SystemToast inModal modalActive={visible} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1.5,
    borderColor: Colors.brand.gold,
    alignItems: 'center',
    shadowColor: Colors.brand.gold,
    shadowOpacity: 0.24,
    shadowRadius: 20,
    elevation: 10,
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  systemTag: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  systemTagText: {
    color: Colors.brand.gold,
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.5,
  },
  closeBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestArea: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.md,
    width: 120,
    height: 120,
  },
  glowCircle: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: 'rgba(245, 158, 11, 0.22)',
  },
  chestTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestEmoji: {
    fontSize: 64,
  },
  title: {
    color: Colors.text.primary,
    fontSize: 18,
    fontFamily: Fonts.extrabold,
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.text.secondary,
    fontSize: 12.5,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  shieldCard: {
    width: '100%',
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderRadius: Radius.md,
    padding: 12,
    gap: 8,
    marginBottom: Spacing.md,
  },
  shieldHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  shieldTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  shieldTitle: {
    color: Colors.brand.gold,
    fontSize: 11.5,
    fontFamily: Fonts.extrabold,
  },
  shieldOwnedBadge: {
    color: Colors.text.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  shieldTrack: {
    height: 7,
    backgroundColor: Colors.bg.elevated,
    borderRadius: 4,
    overflow: 'hidden',
  },
  shieldFill: {
    height: '100%',
    borderRadius: 4,
  },
  shieldSubText: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    fontFamily: Fonts.regular,
    lineHeight: 16,
  },
  adviceBox: {
    width: '100%',
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  adviceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  adviceHeaderLabel: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.4,
  },
  adviceText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.regular,
    lineHeight: 17,
  },
  actionBtnOpen: {
    width: '100%',
    minHeight: 48,
    backgroundColor: Colors.brand.gold,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.lg,
    shadowColor: Colors.brand.gold,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  actionBtnOpenText: {
    color: Colors.text.inverse,
    fontSize: 14,
    fontFamily: Fonts.extrabold,
  },
  actionBtnDone: {
    width: '100%',
    minHeight: 48,
    backgroundColor: Colors.brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.lg,
  },
  actionBtnDoneText: {
    color: Colors.text.inverse,
    fontSize: 14,
    fontFamily: Fonts.extrabold,
  },
});
