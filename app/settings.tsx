import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeScreen } from '../components/ui/SafeScreen';
import { Colors, Fonts, Radius, Spacing } from '../constants/theme';
import { useUserStore, DEFAULT_STATS, isUserKneeSensitive, type UserProfile } from '../stores/userStore';
import { useProgressStore } from '../stores/progressStore';
import { usePlanStore } from '../stores/planStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { useCortexEnergyStore } from '../stores/cortexEnergyStore';
import { useUpdateStore } from '../stores/updateStore';
import { useSmartwatchStore } from '../stores/smartwatchStore';
import { SMARTWATCH_BRANDS } from '../constants/smartwatch';
import { SoundEffects } from '../services/soundEffects';
import { CORTEXNotifications } from '../services/notifications';
import { Haptics } from '../services/haptics';
import { getCurrentAppVersion } from '../services/updateService';
import { PlanAlarmModal } from '../components/plans/PlanAlarmModal';
import { SmartwatchSyncModal } from '../components/smartwatch/SmartwatchSyncModal';
import { CortexKeyModal } from '../components/ai/CortexKeyModal';

const EQUIPMENT_OPTIONS = [
  { id: 'none', label: 'Sin equipo (Peso Corporal)', emoji: '🏠', desc: 'Flexiones, sentadillas, planchas' },
  { id: 'dumbbells', label: 'Mancuernas', emoji: '🏋️', desc: 'Mancuernas ajustables o peso fijo' },
  { id: 'resistance_band', label: 'Bandas elásticas', emoji: '🔗', desc: 'Bandas de resistencia y bucles' },
  { id: 'gym', label: 'Gimnasio completo', emoji: '🏟️', desc: 'Poleas, máquinas y barras' },
  { id: 'barbell', label: 'Barra y discos', emoji: '🏋️‍♂️', desc: 'Barra olímpica con discos' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { user, updateProfile } = useUserStore();
  const { dailyManaRemaining, isUnlimited, initialize: initEnergy } = useCortexEnergyStore();
  const { isChecking: isCheckingUpdate, checkUpdate } = useUpdateStore();
  const { brand: watchBrand, deviceName: watchDeviceName, isConnected: isConnectedWatch } = useSmartwatchStore();
  const watchBrandConfig = watchBrand ? SMARTWATCH_BRANDS[watchBrand] : null;
  const currentAppVersion = getCurrentAppVersion();

  const [soundEnabled, setSoundEnabled] = useState(SoundEffects.getIsEnabled());
  const [showAlarmModal, setShowAlarmModal] = useState(false);
  const [showSmartwatchModal, setShowSmartwatchModal] = useState(false);
  const [showCortexKeyModal, setShowCortexKeyModal] = useState(false);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [selectedEq, setSelectedEq] = useState<string[]>(user?.equipment || ['none']);
  const [isRebirthing, setIsRebirthing] = useState(false);

  useEffect(() => {
    initEnergy();
  }, [initEnergy]);

  if (!user) return null;

  const isKneeProtected = isUserKneeSensitive(user);
  const activeWorkoutDays = user.workoutDays || [1, 2, 3, 4, 5];

  const handleToggleEq = (id: string) => {
    setSelectedEq((prev) => {
      if (id === 'none') {
        return prev.includes('none') ? [] : ['none'];
      }
      const withoutNone = prev.filter((e) => e !== 'none');
      return withoutNone.includes(id) ? withoutNone.filter((e) => e !== id) : [...withoutNone, id];
    });
  };

  const handleSaveEquipment = async () => {
    const finalEq = selectedEq.length === 0 ? ['none'] : selectedEq;
    await updateProfile({ equipment: finalEq });
    setShowEquipmentModal(false);
    Alert.alert(
      'Arsenal Calibrado',
      finalEq.includes('none')
        ? 'Entrenamientos ajustados 100% a peso corporal.'
        : 'Equipamiento actualizado para tus rutinas.'
    );
  };

  const handleRebirth = () => {
    Alert.alert(
      '¿Activar Protocolo Renacer?',
      `Esto borrará permanentemente tu nivel actual (${user.level}), rango (${user.rank}) e historial local para empezar desde Nivel 1.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, reiniciar desde 0',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsRebirthing(true);
              const uid = user.uid;
              await AsyncStorage.clear().catch(() => {});
              await useProgressStore.getState().resetProgress(uid);
              usePlanStore.getState().resetPlan();
              await useWorkoutStore.getState().resetWorkoutStore();

              const cleanProfile: UserProfile = {
                uid,
                name: user.name || 'Cazador',
                email: '',
                totalXP: 0,
                level: 1,
                rank: 'E',
                stats: { ...DEFAULT_STATS },
                streak: 0,
                lastActiveDate: '',
                goals: [],
                fitnessLevel: 'beginner',
                equipment: ['none'],
                workoutsCompleted: 0,
                questsCompleted: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };

              useUserStore.getState().setUser(cleanProfile);
              router.replace('/(auth)/onboarding');
            } catch {
              Alert.alert('Error', 'No se pudo reiniciar la cuenta local.');
            } finally {
              setIsRebirthing(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeScreen style={styles.safe}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.75}>
          <Ionicons name="arrow-back" size={20} color={Colors.text.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Ajustes del Sistema</Text>
          <Text style={styles.headerSub}>Preferencias, días de entrenamiento y dispositivos</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* 1. Días de Combate y Blindaje de Racha */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="calendar-outline" size={18} color={Colors.brand.primary} />
              <Text style={styles.cardTitle}>Días de Combate</Text>
            </View>
            <Text style={styles.badgeSuccess}>🛡️ Racha Blindada</Text>
          </View>
          <Text style={styles.cardDesc}>
            Los días sin marcar son descanso táctico: tu racha nunca se corta por descansar.
          </Text>
          <View style={styles.weekDaysGrid}>
            {[
              { day: 1, label: 'Lun' },
              { day: 2, label: 'Mar' },
              { day: 3, label: 'Mié' },
              { day: 4, label: 'Jue' },
              { day: 5, label: 'Vie' },
              { day: 6, label: 'Sáb' },
              { day: 0, label: 'Dom' },
            ].map(({ day, label }) => {
              const isSelected = activeWorkoutDays.includes(day);
              return (
                <TouchableOpacity
                  key={day}
                  style={[styles.dayPill, isSelected && styles.dayPillActive]}
                  onPress={async () => {
                    let nextDays: number[];
                    if (isSelected) {
                      if (activeWorkoutDays.length <= 1) {
                        Alert.alert('Mínimo Requerido', 'Mantén al menos 1 día activo.');
                        return;
                      }
                      nextDays = activeWorkoutDays.filter((d) => d !== day);
                    } else {
                      nextDays = [...activeWorkoutDays, day].sort((a, b) => a - b);
                    }
                    Haptics.light();
                    await updateProfile({ workoutDays: nextDays });
                  }}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.dayLabel, isSelected && styles.dayLabelActive]}>{label}</Text>
                  <Text style={styles.dayEmoji}>{isSelected ? '⚔️' : '🛡️'}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 2. Entrenamiento y Biomecánica */}
        <Text style={styles.sectionLabel}>ENTRENAMIENTO & HARDWARE</Text>
        <View style={styles.listCard}>
          <TouchableOpacity
            style={styles.rowItem}
            onPress={async () => {
              Haptics.medium();
              await updateProfile({ kneeFriendly: !user.kneeFriendly });
            }}
            activeOpacity={0.75}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
              <Ionicons name="shield-checkmark-outline" size={18} color={Colors.brand.success} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Protección Articular (Rodillas Seguras)</Text>
              <Text style={styles.rowSub}>
                {isKneeProtected ? 'Filtra saltos y alto impacto' : 'Incluye variantes pliométricas'}
              </Text>
            </View>
            <View style={[styles.togglePill, isKneeProtected && styles.togglePillOn]}>
              <Text style={[styles.toggleText, isKneeProtected && styles.toggleTextOn]}>
                {isKneeProtected ? 'ON' : 'OFF'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rowItem}
            onPress={() => {
              setSelectedEq(user.equipment || ['none']);
              setShowEquipmentModal(true);
            }}
            activeOpacity={0.75}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(0, 229, 255, 0.14)' }]}>
              <Ionicons name="barbell-outline" size={18} color={Colors.brand.primary} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Equipamiento Disponible</Text>
              <Text style={styles.rowSub}>{(user.equipment || ['none']).join(', ')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.rowItem, { borderBottomWidth: 0 }]}
            onPress={() => setShowSmartwatchModal(true)}
            activeOpacity={0.75}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
              <Ionicons name="watch-outline" size={18} color={Colors.brand.success} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Bio-Nexo Smartwatch</Text>
              <Text style={styles.rowSub}>
                {isConnectedWatch && watchBrandConfig
                  ? `${watchBrandConfig.name} • ${watchDeviceName}`
                  : 'Vincular Samsung, Apple, Cubitt o Xiaomi'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
          </TouchableOpacity>
        </View>

        {/* 3. Sistema CORTEX, Alertas y Parches */}
        <Text style={styles.sectionLabel}>SISTEMA & NOTIFICACIONES</Text>
        <View style={styles.listCard}>
          <TouchableOpacity
            style={styles.rowItem}
            onPress={() => setShowCortexKeyModal(true)}
            activeOpacity={0.75}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(0, 229, 255, 0.14)' }]}>
              <Ionicons name="hardware-chip-outline" size={18} color={Colors.brand.primary} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Núcleo CORTEX (IA Gemini BYOK)</Text>
              <Text style={styles.rowSub}>
                {isUnlimited ? 'Clave personal vinculada' : `${dailyManaRemaining}/5 Maná disponible hoy`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rowItem}
            onPress={() => setShowAlarmModal(true)}
            activeOpacity={0.75}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(245, 158, 11, 0.14)' }]}>
              <Ionicons name="alarm-outline" size={18} color={Colors.brand.gold} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Alarmas & Hidratación</Text>
              <Text style={styles.rowSub}>Horarios de entrenamiento y recordatorios</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rowItem}
            onPress={async () => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              await SoundEffects.setEnabled(next);
              if (next) SoundEffects.playChime();
              Haptics.light();
            }}
            activeOpacity={0.75}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(139, 92, 246, 0.14)' }]}>
              <Ionicons name="volume-high-outline" size={18} color={Colors.brand.secondary} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Efectos de Sonido</Text>
              <Text style={styles.rowSub}>Feedback acústico en misiones y cronómetro</Text>
            </View>
            <View style={[styles.togglePill, soundEnabled && styles.togglePillOn]}>
              <Text style={[styles.toggleText, soundEnabled && styles.toggleTextOn]}>
                {soundEnabled ? 'ON' : 'OFF'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rowItem}
            onPress={async () => {
              Haptics.medium();
              const granted = await CORTEXNotifications.requestPermissions();
              if (granted) {
                await CORTEXNotifications.scheduleDailyDirectives();
                Alert.alert('Directivas Activas', 'Notificaciones locales sincronizadas.');
              } else {
                Alert.alert('Permiso Requerido', 'Activa las notificaciones en tu sistema.');
              }
            }}
            activeOpacity={0.75}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
              <Ionicons name="notifications-outline" size={18} color={Colors.brand.success} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Notificaciones Push Locales</Text>
              <Text style={styles.rowSub}>Avisos de misión diaria y racha</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.rowItem, { borderBottomWidth: 0 }]}
            onPress={() => {
              Haptics.light();
              checkUpdate(true);
            }}
            disabled={isCheckingUpdate}
            activeOpacity={0.75}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(0, 229, 255, 0.14)' }]}>
              {isCheckingUpdate ? (
                <ActivityIndicator size="small" color={Colors.brand.primary} />
              ) : (
                <Ionicons name="cloud-download-outline" size={18} color={Colors.brand.primary} />
              )}
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Actualizaciones (GitHub OTA)</Text>
              <Text style={styles.rowSub}>Versión v{currentAppVersion} • Buscar nueva APK</Text>
            </View>
            <Text style={styles.actionLink}>{isCheckingUpdate ? '...' : 'Buscar'}</Text>
          </TouchableOpacity>
        </View>

        {/* 4. Zona de Peligro */}
        <TouchableOpacity
          style={styles.rebirthCard}
          onPress={handleRebirth}
          disabled={isRebirthing}
          activeOpacity={0.8}
        >
          <View style={styles.rebirthIconBox}>
            <Ionicons name="refresh-circle-outline" size={20} color={Colors.brand.danger} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rebirthTitle}>Protocolo Renacer</Text>
            <Text style={styles.rebirthSub}>Reiniciar perfil a Nivel 1 y calibrar de nuevo</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.brand.danger} />
        </TouchableOpacity>
      </ScrollView>

      {/* Modal de Equipamiento */}
      <Modal
        visible={showEquipmentModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEquipmentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Calibrar Arsenal</Text>
              <TouchableOpacity onPress={() => setShowEquipmentModal(false)}>
                <Ionicons name="close" size={22} color={Colors.text.secondary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ gap: 10 }}>
              {EQUIPMENT_OPTIONS.map((opt) => {
                const active = selectedEq.includes(opt.id);
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.eqItem, active && styles.eqItemActive]}
                    onPress={() => handleToggleEq(opt.id)}
                  >
                    <Text style={{ fontSize: 22 }}>{opt.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.eqTitle, active && { color: Colors.brand.primary }]}>
                        {opt.label}
                      </Text>
                      <Text style={styles.eqDesc}>{opt.desc}</Text>
                    </View>
                    <Ionicons
                      name={active ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={active ? Colors.brand.primary : Colors.text.muted}
                    />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity style={styles.saveEqBtn} onPress={handleSaveEquipment}>
              <Text style={styles.saveEqBtnText}>Guardar Equipamiento</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <PlanAlarmModal visible={showAlarmModal} onClose={() => setShowAlarmModal(false)} />
      <SmartwatchSyncModal visible={showSmartwatchModal} onClose={() => setShowSmartwatchModal(false)} />
      <CortexKeyModal visible={showCortexKeyModal} onClose={() => setShowCortexKeyModal(false)} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.base,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.bg.secondary,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.text.primary,
    fontSize: 18,
    fontFamily: Fonts.bold,
  },
  headerSub: {
    color: Colors.text.muted,
    fontSize: 11.5,
  },
  container: {
    padding: Spacing.base,
    gap: 14,
    paddingBottom: 40,
  },
  sectionLabel: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.7,
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    padding: 16,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: Colors.text.primary,
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
  badgeSuccess: {
    color: Colors.brand.success,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  cardDesc: {
    color: Colors.text.secondary,
    fontSize: 12,
    lineHeight: 17,
  },
  weekDaysGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  dayPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dayPillActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    borderColor: Colors.brand.primary,
  },
  dayLabel: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  dayLabelActive: {
    color: Colors.brand.primary,
  },
  dayEmoji: {
    fontSize: 11,
    marginTop: 2,
  },
  listCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    color: Colors.text.primary,
    fontSize: 13.5,
    fontFamily: Fonts.bold,
  },
  rowSub: {
    color: Colors.text.muted,
    fontSize: 11.5,
    marginTop: 1,
  },
  togglePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  togglePillOn: {
    backgroundColor: 'rgba(0, 229, 255, 0.16)',
    borderColor: Colors.brand.primary,
  },
  toggleText: {
    color: Colors.text.muted,
    fontSize: 10.5,
    fontFamily: Fonts.bold,
  },
  toggleTextOn: {
    color: Colors.brand.primary,
  },
  actionLink: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  rebirthCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: Radius.xl,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginTop: 6,
  },
  rebirthIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rebirthTitle: {
    color: Colors.brand.danger,
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  rebirthSub: {
    color: Colors.text.muted,
    fontSize: 11.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: Colors.bg.secondary,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    maxHeight: '82%',
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: Colors.text.primary,
    fontSize: 17,
    fontFamily: Fonts.bold,
  },
  eqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: Radius.lg,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  eqItemActive: {
    borderColor: Colors.brand.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
  },
  eqTitle: {
    color: Colors.text.primary,
    fontSize: 13.5,
    fontFamily: Fonts.bold,
  },
  eqDesc: {
    color: Colors.text.muted,
    fontSize: 11,
  },
  saveEqBtn: {
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveEqBtnText: {
    color: Colors.text.inverse,
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
});
