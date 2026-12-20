import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Easing,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CortexVoice } from '../../services/cortexVoice';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import { SystemToast } from '../ui/SystemToast';

interface DailyCompletionModalProps {
  visible: boolean;
  onClose: () => void;
  bonusXP?: number;
  isRoutineCompleted?: boolean;
}

export function DailyCompletionModal({
  visible,
  onClose,
  bonusXP = 300,
  isRoutineCompleted = false,
}: DailyCompletionModalProps) {
  const scaleAnim = useRef(new Animated.Value(0.7)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();

      const speech = isRoutineCompleted
        ? 'Felicidades. Has completado todas las misiones y tu rutina del día. Tu racha ha sido protegida y avanzada.'
        : 'Felicidades. Has completado las cinco misiones de hoy. Recuerda completar también tu rutina de entrenamiento para asegurar tu racha.';

      CortexVoice.speak(speech);

      return () => {
        CortexVoice.stop();
      };
    }
  }, [visible, isRoutineCompleted]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.modalCard,
              {
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.systemBadge}>
              <Ionicons name="sparkles" size={14} color={Colors.brand.gold} />
              <Text style={styles.systemBadgeText}>Notificación del Sistema · CORTEX</Text>
            </View>

            <View style={styles.trophyWrapper}>
              <View style={styles.trophyCircle}>
                <Ionicons name="trophy" size={50} color={Colors.brand.gold} />
              </View>
            </View>

            <Text style={styles.title}>Todas las misiones de hoy cumplidas</Text>
            <View style={styles.clearBadge}>
              <Text style={styles.clearBadgeText}>Protocolo diario 100% completado</Text>
            </View>

            <Text style={styles.description}>
              Excelente desempeño. Has completado las 5 misiones de entrenamiento del día.
            </Text>

            <View style={styles.rewardBox}>
              <View style={styles.rewardRow}>
                <View style={styles.rewardIconBg}>
                  <Ionicons name="flash" size={20} color={Colors.brand.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rewardLabel}>BONO DE EXPERIENCIA DIARIO</Text>
                  <Text style={styles.rewardValue}>+{bonusXP} XP Extras</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.rewardRow}>
                <View
                  style={[
                    styles.rewardIconBg,
                    {
                      backgroundColor: isRoutineCompleted
                        ? 'rgba(16, 185, 129, 0.15)'
                        : 'rgba(245, 158, 11, 0.15)',
                    },
                  ]}
                >
                  <Ionicons
                    name={isRoutineCompleted ? 'shield-checkmark' : 'hourglass-outline'}
                    size={20}
                    color={isRoutineCompleted ? Colors.brand.success : Colors.brand.gold}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rewardLabel}>ESTADO DE RACHA</Text>
                  <Text
                    style={[
                      styles.rewardValue,
                      { color: isRoutineCompleted ? Colors.brand.success : Colors.brand.gold },
                    ]}
                  >
                    {isRoutineCompleted
                      ? 'Racha de entrenamiento asegurada'
                      : 'Falta rutina para asegurar racha'}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.claimBtn}
              onPress={onClose}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-done" size={20} color={Colors.text.inverse} />
              <Text style={styles.claimBtnText}>Reclamar recompensa y continuar</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
        <SystemToast inModal modalActive={visible} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.base,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.brand.gold,
  },
  systemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    marginBottom: Spacing.md,
  },
  systemBadgeText: {
    color: Colors.brand.gold,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  trophyWrapper: {
    marginVertical: Spacing.sm,
  },
  trophyCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(245, 158, 11, 0.5)',
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.xl,
    fontFamily: Fonts.semibold,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 28,
  },
  clearBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    marginTop: 6,
  },
  clearBadgeText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  description: {
    color: Colors.text.secondary,
    fontSize: Fonts.sizes.sm,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    lineHeight: 20,
    marginVertical: Spacing.md,
  },
  rewardBox: {
    width: '100%',
    backgroundColor: Colors.bg.secondary,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rewardIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardLabel: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  rewardValue: {
    color: Colors.brand.gold,
    fontSize: Fonts.sizes.base,
    fontFamily: Fonts.bold,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
  claimBtn: {
    width: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.brand.gold,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  claimBtnText: {
    color: Colors.text.inverse,
    fontSize: Fonts.sizes.base,
    fontFamily: Fonts.semibold,
  },
});
