import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { useUserStore } from '../../stores/userStore';
import { Haptics } from '../../services/haptics';
import { SoundEffects } from '../../services/soundEffects';
import { CortexVoice } from '../../services/cortexVoice';
import { StreakShieldService } from '../../services/streakShieldService';

interface DailyRewardChestModalProps {
  visible: boolean;
  onClose: () => void;
  onClaimed?: () => void;
}

const CORTEX_TACTICAL_QUOTES = [
  'El descanso activo y la hidratación estructurada multiplican por dos la hipertrofia miofibrilar.',
  'La cadencia excéntrica de 3 segundos recluta hasta un 38% más de unidades motoras profundas.',
  'La constancia es la única estadística inmutable que transforma a un Cazador Rango E en Soberano.',
  'Controlar la respiración diafragmática durante el esfuerzo previene picos excesivos de presión arterial.',
  'Cada repetición con rango de movimiento completo estimula la síntesis proteica de forma óptima.',
  'El verdadero poder se forja en los días en que tu mente busca excusas pero tu disciplina prevalece.',
];

export function DailyRewardChestModal({
  visible,
  onClose,
  onClaimed,
}: DailyRewardChestModalProps) {
  const { user, addXP } = useUserStore();
  const [isOpened, setIsOpened] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState('');
  const [shieldProgress, setShieldProgress] = useState({ claims: 0, goal: 7, shields: 1 });
  const [shieldAwardedNow, setShieldAwardedNow] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (visible) {
      setIsOpened(false);
      setShieldAwardedNow(false);
      const quote =
        CORTEX_TACTICAL_QUOTES[Math.floor(Math.random() * CORTEX_TACTICAL_QUOTES.length)];
      setSelectedQuote(quote);

      const uid = user?.uid || 'guest';
      StreakShieldService.getChestShieldProgress(uid).then(setShieldProgress);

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
      return () => pulse.stop();
    }
  }, [visible, user?.uid]);

  const handleOpenChest = async () => {
    if (isOpened) return;

    Haptics.triumph();
    SoundEffects.playLevelUp();
    setIsOpened(true);

    const uid = user?.uid || 'guest';
    const todayKey = new Date().toISOString().slice(0, 10);

    await addXP(50, 'vitality', true);
    const res = await StreakShieldService.recordDailyChestClaim(uid);
    setShieldProgress({ claims: res.claims, goal: res.goal, shields: res.shieldsTotal });
    setShieldAwardedNow(res.shieldAwarded);

    await AsyncStorage.setItem(`@fitrise_daily_chest_${uid}_${todayKey}`, 'claimed');

    CortexVoice.speak(
      res.shieldAwarded
        ? 'Caja de suministros desbloqueada. Recibes cincuenta puntos de experiencia y un Escudo Protector de racha.'
        : 'Caja de suministros desbloqueada. Has recibido cincuenta puntos de experiencia.'
    );

    if (onClaimed) onClaimed();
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
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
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
              disabled={isOpened}
              activeOpacity={0.85}
              style={styles.chestTouch}
            >
              <Text style={styles.chestEmoji}>{isOpened ? '💎' : '🎁'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>
            {isOpened ? '¡Suministro Desplegado!' : 'Cofre Diario del Cazador'}
          </Text>
          <Text style={styles.subtitle}>
            {isOpened
              ? '+50 EXP + +1 Vitalidad añadidos a tu estado'
              : 'Reclama EXP diario y carga tu Escudo Protector de Racha'}
          </Text>

          {/* Utilidad Táctica Real: Progreso hacia Escudo Protector */}
          <View style={styles.shieldCard}>
            <View style={styles.shieldHeaderRow}>
              <View style={styles.shieldTitleRow}>
                <Ionicons name="shield-checkmark" size={15} color={Colors.brand.gold} />
                <Text style={styles.shieldTitle}>Progreso de Escudo Protector</Text>
              </View>
              <Text style={styles.shieldOwnedBadge}>
                🛡️ {shieldProgress.shields}/3 activos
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
              style={styles.actionBtnOpen}
              onPress={handleOpenChest}
              activeOpacity={0.85}
            >
              <Ionicons name="key-outline" size={18} color={Colors.text.inverse} />
              <Text style={styles.actionBtnOpenText}>Abrir Cofre (+50 EXP)</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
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
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  closeBtn: {
    padding: 4,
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
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.text.secondary,
    fontSize: 12.5,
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
  },
  shieldTitle: {
    color: Colors.brand.gold,
    fontSize: 11.5,
    fontWeight: '800',
  },
  shieldOwnedBadge: {
    color: Colors.text.primary,
    fontSize: 11,
    fontWeight: '700',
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
    fontSize: 11,
    lineHeight: 15,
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
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  adviceText: {
    color: Colors.text.secondary,
    fontSize: 12,
    lineHeight: 17,
  },
  actionBtnOpen: {
    width: '100%',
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
    fontWeight: '800',
  },
  actionBtnDone: {
    width: '100%',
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
    fontWeight: '800',
  },
});
