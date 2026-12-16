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

      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.12,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();

      const speech = isRoutineCompleted
        ? '¡Felicidades, Cazador! Has completado todas las misiones y tu rutina del día. Tu racha de combate ha sido protegida y avanzada con éxito.'
        : '¡Felicidades, Cazador! Has completado las cinco misiones de hoy con excelencia táctica. Recuerda completar también tu rutina de entrenamiento para blindar y avanzar tu racha.';

      CortexVoice.speak(speech);

      return () => {
        pulseLoop.stop();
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
              <Text style={styles.systemBadgeText}>NOTIFICACIÓN DEL SISTEMA • CORTEX</Text>
            </View>

            <Animated.View
              style={[
                styles.trophyWrapper,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              <View style={styles.trophyCircle}>
                <Ionicons name="trophy" size={54} color={Colors.brand.gold} />
              </View>
            </Animated.View>

            <Text style={styles.title}>¡TODAS LAS MISIONES DE HOY CUMPLIDAS!</Text>
            <View style={styles.clearBadge}>
              <Text style={styles.clearBadgeText}>PROTOCOLO DIARIO 100% CLEAR ⚡</Text>
            </View>

            <Text style={styles.description}>
              ¡Excelente desempeño, Cazador! Has completado las 5 misiones de entrenamiento del día con disciplina implacable.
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
                      ? 'Racha de Combate Blindada 🔥'
                      : 'Falta Rutina para Asegurar Racha ⏳'}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.claimBtn}
              onPress={onClose}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-done" size={22} color={Colors.text.inverse} />
              <Text style={styles.claimBtnText}>¡Reclamar Recompensa y Continuar!</Text>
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
    borderWidth: 1.5,
    borderColor: Colors.brand.gold,
    shadowColor: Colors.brand.gold,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 12,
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
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.8,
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
    fontFamily: Fonts.extrabold,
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
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.8,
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
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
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
    shadowColor: Colors.brand.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  claimBtnText: {
    color: Colors.text.inverse,
    fontSize: Fonts.sizes.base,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
});
