import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  TextInput,
  Animated,
  Modal,
} from 'react-native';
import { SafeScreen } from '../../components/ui/SafeScreen';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserStore } from '../../stores/userStore';
import { usePlanStore } from '../../stores/planStore';
import { useToastStore } from '../../stores/toastStore';
import { generateWorkoutPlan } from '../../services/gemini';
import { Card } from '../../components/ui/Card';
import { Colors, Fonts, Spacing, Radius, getContrastTextColor } from '../../constants/theme';
import { TRAINING_PLANS, type PlanType, type TrainingPlan } from '../../constants/plans';
import {
  getAdaptedPlansForUser,
  type AdaptedTrainingPlan,
  generateProceduralCustomDungeon,
} from '../../services/exerciseRoutineEngine';
import { PlanAlarmModal } from '../../components/plans/PlanAlarmModal';
import { PlanCircuitModal, type CustomCircuitData } from '../../components/plans/PlanCircuitModal';
import { PlanCompletedModal } from '../../components/plans/PlanCompletedModal';
import { RestAdvisoryModal } from '../../components/plans/RestAdvisoryModal';
import { StreakEngine, getLocalDateKey } from '../../services/streakEngine';
import {
  resolveExerciseGuide,
  validateAndAdaptCircuit,
  adaptCircuitForUser,
} from '../../constants/exercises';
import { ExerciseMedia } from '../../components/ui/ExerciseMedia';
import type { Quest } from '../../components/gamification/QuestCard';
import { type CircuitExercise, getPlanDayCircuit } from '../../constants/plans';
import {
  CortexDirective,
  type CortexDirectiveResult,
  type RecalibrationFocus,
} from '../../services/cortexDirectiveService';
import {
  getCurrentWeeklyBoss,
  isBossRaidAvailable,
  getBossCountdown,
  getCurrentWeekKey,
  WEEKLY_BOSSES,
  type BossCountdown,
} from '../../constants/bosses';
import { useBossStore } from '../../stores/bossStore';
import { useAchievementStore } from '../../stores/achievementStore';
import { Haptics } from '../../services/haptics';
import { SoundEffects } from '../../services/soundEffects';
import { RecoveryModal } from '../../components/recovery/RecoveryModal';
import { useSmartwatchStore } from '../../stores/smartwatchStore';
import { SMARTWATCH_BRANDS } from '../../constants/smartwatch';
import { useCortexEnergyStore } from '../../stores/cortexEnergyStore';
import { CortexKeyModal } from '../../components/ai/CortexKeyModal';
import { useShadowArmyStore, getBossShadowPreview } from '../../stores/shadowArmyStore';
import { type HunterStatKey } from '../../services/exerciseRoutineEngine';
import { ShadowArmyModal } from '../../components/workout/ShadowArmyModal';
import { RaidClearShareModal } from '../../components/workout/RaidClearShareModal';
import type { UserContext } from '../../services/gemini';

const WORKOUT_TYPES = [
  { id: 'full', label: 'Full Body', icon: 'barbell-outline', duration: 30, focus: 'Cuerpo Completo' },
  { id: 'upper', label: 'Tren Superior', icon: 'shield-outline', duration: 25, focus: 'Pecho, Espalda y Brazos' },
  { id: 'lower', label: 'Pierna & Glúteos', icon: 'walk-outline', duration: 25, focus: 'Cuádriceps y Cadera' },
  { id: 'cardio', label: 'Cardio Hunter', icon: 'flash-outline', duration: 20, focus: 'HIIT Metabólico' },
  { id: 'core', label: 'Fuerza de Core', icon: 'locate-outline', duration: 15, focus: 'Abdomen y Transverso' },
  { id: 'flexibility', label: 'Movilidad & Yoga', icon: 'body-outline', duration: 20, focus: 'Flexibilidad y Descanso' },
];

const RECALIBRATION_OPTIONS: { id: RecalibrationFocus; label: string; desc: string; icon: any; emoji: string }[] = [
  { id: 'push', label: 'Sobrecarga de Empuje', desc: 'Pectorales, Deltoides Anterior y Tríceps', icon: 'shield-outline', emoji: '🛡️' },
  { id: 'pull', label: 'Tracción & Espalda', desc: 'Dorsales, Romboides y Bíceps', icon: 'barbell-outline', emoji: '🦅' },
  { id: 'legs', label: 'Cimientos & Piernas', desc: 'Cuádriceps, Glúteos y Gemelos', icon: 'walk-outline', emoji: '🦵' },
  { id: 'core', label: 'Blindaje Central', desc: 'Abdomen 360°, Transverso y Oblicuos', icon: 'locate-outline', emoji: '🛡️' },
  { id: 'fullbody', label: 'Combate Full Body', desc: 'Estímulo global multiarticular', icon: 'flash-outline', emoji: '⚔️' },
  { id: 'hiit', label: 'Incinerador Metabólico', desc: 'HIIT de alta cadencia y quema grasa', icon: 'flame-outline', emoji: '🔥' },
  { id: 'calisthenics', label: 'Calistenia Pura', desc: 'Dominio de peso corporal sin equipamiento', icon: 'fitness-outline', emoji: '🤸' },
  { id: 'express', label: 'Incursión Exprés (15 min)', desc: 'Máxima densidad en tiempo reducido', icon: 'time-outline', emoji: '⏱️' },
  { id: 'joint_safe', label: 'Regeneración & Cero Impacto', desc: 'Articulaciones seguras y descompresión', icon: 'body-outline', emoji: '🧘' },
  { id: 'auto', label: 'Restablecer a Cálculo CORTEX', desc: 'El Sistema decide según el día de la semana', icon: 'hardware-chip-outline', emoji: '🤖' },
];

export default function WorkoutsScreen() {
  const { user, addXP } = useUserStore();
  const { unlockAchievement } = useAchievementStore();
  const {
    defeatedBossIds,
    getActiveBoss,
    isBossDefeated,
    hasDefeatedBossThisWeek,
    isAllBossesDefeated,
    recordBossDefeat,
    initialize: initBossStore,
    resetBossProgress,
  } = useBossStore();

  useEffect(() => {
    if (user?.uid) {
      initBossStore(user.uid);
    }
  }, [user?.uid, initBossStore]);

  const currentBoss = getActiveBoss();
  const isBossDefeatedThisWeek = hasDefeatedBossThisWeek() || isBossDefeated(currentBoss.id);
  const bossStepNumber = Math.min(
    WEEKLY_BOSSES.length,
    WEEKLY_BOSSES.findIndex((b) => b.id === currentBoss.id) + 1
  );
  const {
    activePlanId,
    completedDayNumbers,
    setActivePlan,
    completePlanDay,
    alarmSettings,
    getActivePlan,
    isCurrentPlanCompleted,
    getRecommendedNextPlan,
    resetCurrentPlanProgress,
  } = usePlanStore();

  const mainScrollRef = useRef<any>(null);
  const [showPlanCompletedModal, setShowPlanCompletedModal] = useState(false);
  const [completedModalPlan, setCompletedModalPlan] = useState<TrainingPlan | null>(null);
  const [showRestAdvisoryModal, setShowRestAdvisoryModal] = useState(false);
  const [pendingRestDayNumber, setPendingRestDayNumber] = useState<number>(1);
  const [pendingRestPlan, setPendingRestPlan] = useState<TrainingPlan | null>(null);

  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<'plans' | 'boss' | 'express'>('plans');
  const completingDungeonRef = useRef(false);
  const togglingDayRef = useRef(false);

  useEffect(() => {
    if (tab === 'boss' || tab === 'express' || tab === 'plans') {
      setActiveTab(tab);
    }
  }, [tab]);
  const [selectedPlanCategory, setSelectedPlanCategory] = useState<PlanType | 'all'>('all');
  const [catalogExpanded, setCatalogExpanded] = useState(false);
  const [circuitAutoStart, setCircuitAutoStart] = useState(true);
  const [showAlarmModal, setShowAlarmModal] = useState(false);
  const [showAllDays, setShowAllDays] = useState(false);
  const [showCircuitModal, setShowCircuitModal] = useState(false);
  const [circuitDayNumber, setCircuitDayNumber] = useState(1);

  // Directivas de CORTEX & Recalibración
  const [cortexDirectives, setCortexDirectives] = useState<CortexDirectiveResult | null>(null);
  const [showRecalibrateModal, setShowRecalibrateModal] = useState(false);
  const [isRecalibrating, setIsRecalibrating] = useState(false);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      await usePlanStore.getState().initialize();
      const res = await CortexDirective.getCortexDirectives(user);
      if (!isMounted) return;
      setCortexDirectives(res);
      await usePlanStore.getState().syncCortexDailyDirective(user);
    })();
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Custom AI Dungeon state
  const [selectedType, setSelectedType] = useState<string | null>('full');
  const [loading, setLoading] = useState(false);
  const [workout, setWorkout] = useState<any>(null);
  const [dungeonCircuit, setDungeonCircuit] = useState<CustomCircuitData | null>(null);
  const [showDungeonModal, setShowDungeonModal] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [bossCountdown, setBossCountdown] = useState<BossCountdown>(getBossCountdown());
  const [bossCombatEnv, setBossCombatEnv] = useState<'home' | 'gym'>(user?.bossCombatLocation || 'home');
  const currentWeekKey = getCurrentWeekKey();
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showShadowArmyModal, setShowShadowArmyModal] = useState(false);
  const [showBossVictoryShareModal, setShowBossVictoryShareModal] = useState(false);
  const [lastDefeatedBossInfo, setLastDefeatedBossInfo] = useState<any>(null);
  const { soldiers, initialize: initShadowArmy, extractShadow } = useShadowArmyStore();
  const { dailyManaRemaining, isUnlimited, initialize: initEnergy } = useCortexEnergyStore();

  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    initEnergy();
    if (user?.uid) {
      initShadowArmy(user.uid);
    }
  }, [initEnergy, initShadowArmy, user?.uid]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1600,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const {
    brand: watchBrand,
    isConnected: isWatchConnected,
    metrics: watchMetrics,
    adaptiveWorkout,
  } = useSmartwatchStore();
  const watchBrandConfig = watchBrand ? SMARTWATCH_BRANDS[watchBrand] : null;

  const handleLaunchSmartwatchCircuit = () => {
    if (!adaptiveWorkout) return;
    const customData: CustomCircuitData = {
      title: adaptiveWorkout.title,
      subtitle: adaptiveWorkout.subtitle,
      duration: adaptiveWorkout.estimatedMinutes,
      xpReward: adaptiveWorkout.xpReward,
      circuit: adaptiveWorkout.exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        targetCount: ex.targetCount,
        repsLabel: ex.reps,
        imageKey: ex.imageKey,
        muscles: ex.muscles,
        sets: ex.sets,
        restTimeSeconds: 20,
        xpReward: Math.round(adaptiveWorkout.xpReward / adaptiveWorkout.exercises.length),
      })),
      emoji: '⌚',
    };
    setDungeonCircuit(customData);
    setShowDungeonModal(true);
    Haptics.medium();
  };

  useEffect(() => {
    usePlanStore.getState().initialize();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setBossCountdown(getBossCountdown());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activePlan = getActivePlan();

  const userContext: UserContext | null = user
    ? {
        name: user.name,
        level: user.level,
        rank: user.rank,
        totalXP: user.totalXP,
        stats: user.stats,
        streak: user.streak,
        goals: user.goals,
        fitnessLevel: user.fitnessLevel,
        equipment: user.equipment,
        age: user.age,
        weight: user.weight,
        height: user.height,
      }
    : null;

  const generateWorkout = async () => {
    if (!selectedType || !userContext) return;
    const type = WORKOUT_TYPES.find((t) => t.id === selectedType);
    if (!type) return;

    setLoading(true);
    setWorkout(null);
    setDungeonCircuit(null);
    try {
      const raw = await generateWorkoutPlan(userContext, type.duration, type.label);
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);

        const rawMain = parsed.main || [];
        const rawCircuitExercises: CircuitExercise[] = rawMain.map((ex: any) => {
          const guide = resolveExerciseGuide(ex.exercise || '');
          const repMatch = String(ex.reps || '').match(/\d+/);
          const targetCount = repMatch ? parseInt(repMatch[0], 10) : guide.targetCount;

          return {
            id: guide.imageKey,
            name: ex.exercise || guide.name,
            targetCount: Math.min(Math.max(targetCount, 6), 25),
            repsLabel: `${targetCount} reps lentas`,
            imageKey: guide.imageKey,
            muscles: guide.muscles,
            sets: ex.sets || 3,
            restTimeSeconds: 20, // 20s como solicitado
            xpReward: ex.xp || 30,
          };
        });

        const userProfile = {
          fitnessLevel: user?.fitnessLevel || 'beginner',
          level: user?.level || 1,
          equipment: user?.equipment || ['none'],
          weight: user?.weight,
          height: user?.height,
          kneeFriendly: user?.kneeFriendly,
        };
        const validatedCircuit = adaptCircuitForUser(
          rawCircuitExercises.length > 0
            ? rawCircuitExercises
            : getPlanDayCircuit(TRAINING_PLANS[0], 1, userProfile),
          userProfile
        );

        parsed.main = validatedCircuit.map((c) => ({
          exercise: c.name,
          sets: c.sets,
          reps: c.repsLabel,
          xp: c.xpReward,
        }));
        parsed._validatedCircuit = validatedCircuit;
        parsed._duration = type.duration;
        parsed._focus = type.focus;
        setWorkout(parsed);

        const customData: CustomCircuitData = {
          title: parsed.title || `Mazmorra: ${type.label}`,
          subtitle: type.focus,
          duration: type.duration,
          xpReward: parsed.totalXP || 150,
          circuit: validatedCircuit,
          emoji: '⚡',
        };

        setDungeonCircuit(customData);
        setShowDungeonModal(true);
      } else {
        const localCircuit = generateProceduralCustomDungeon(type.label, type.duration, userAdaptationProfile);
        const totalXp = 160 + (user?.level || 1) * 3;
        const customData: CustomCircuitData = {
          title: `Mazmorra CORTEX: ${type.label}`,
          subtitle: type.focus,
          duration: type.duration,
          xpReward: totalXp,
          circuit: localCircuit,
          emoji: '⚡',
        };
        setWorkout({
          title: customData.title,
          totalXP: totalXp,
          main: localCircuit.map((c) => ({ exercise: c.name, sets: c.sets, reps: c.repsLabel, xp: c.xpReward })),
          _validatedCircuit: localCircuit,
          _duration: type.duration,
          _focus: type.focus,
        });
        setDungeonCircuit(customData);
        setShowDungeonModal(true);
      }
    } catch (err: any) {
      if (err?.message === 'MANA_DEPLETED') {
        Alert.alert(
          '⚡ Maná Neural Agotado',
          'Has utilizado tus 5 consultas diarias gratuitas de CORTEX. ¿Deseas vincular tu propia clave gratuita de Google Gemini para invocar mazmorras sin límite diario?',
          [
            { text: 'Más tarde', style: 'cancel' },
            { text: '👑 Activar Ilimitado', onPress: () => setShowKeyModal(true) },
          ]
        );
      } else if (err?.message === 'INVALID_PERSONAL_KEY') {
        Alert.alert(
          '⚠️ Clave Inválida',
          'Tu clave personal de Gemini no fue aceptada o ha expirado. Revísala en el gestor de claves CORTEX.',
          [
            { text: 'Cerrar', style: 'cancel' },
            { text: 'Gestionar Clave', onPress: () => setShowKeyModal(true) },
          ]
        );
      } else {
        const localCircuit = generateProceduralCustomDungeon(type.label, type.duration, userAdaptationProfile);
        const totalXp = 160 + (user?.level || 1) * 3;
        const customData: CustomCircuitData = {
          title: `Mazmorra CORTEX: ${type.label}`,
          subtitle: type.focus,
          duration: type.duration,
          xpReward: totalXp,
          circuit: localCircuit,
          emoji: '⚡',
        };
        setWorkout({
          title: customData.title,
          totalXP: totalXp,
          main: localCircuit.map((c) => ({ exercise: c.name, sets: c.sets, reps: c.repsLabel, xp: c.xpReward })),
          _validatedCircuit: localCircuit,
          _duration: type.duration,
          _focus: type.focus,
        });
        setDungeonCircuit(customData);
        setShowDungeonModal(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchExpressWorkout = () => {
    if (!workout) return;
    const circuitToRun: CircuitExercise[] = Array.isArray(workout._validatedCircuit) && workout._validatedCircuit.length > 0
      ? workout._validatedCircuit
      : (workout.main || []).map((ex: any) => {
          const g = resolveExerciseGuide(ex.exercise || '');
          return {
            id: g.imageKey,
            name: ex.exercise || g.name,
            targetCount: g.targetCount || 12,
            repsLabel: ex.reps || '12 reps',
            imageKey: g.imageKey,
            muscles: g.muscles,
            sets: ex.sets || 3,
            restTimeSeconds: 20,
            xpReward: ex.xp || 30,
          };
        });
    setDungeonCircuit({
      title: workout.title || 'Mazmorra Exprés CORTEX',
      subtitle: workout._focus || 'Circuito Instantáneo',
      duration: workout._duration || 20,
      xpReward: workout.totalXP || 150,
      circuit: circuitToRun,
      emoji: '⚡',
    });
    setShowDungeonModal(true);
  };

  const handleCompleteDungeonCircuit = async (_: number, xpReward: number, primaryStat?: HunterStatKey) => {
    if (completingDungeonRef.current) return;
    completingDungeonRef.current = true;
    const activeDungeon = dungeonCircuit;
    setShowDungeonModal(false);
    setWorkout(null);
    setDungeonCircuit(null);

    try {
      await addXP(xpReward, primaryStat || 'strength');
      const isBossRaid = !!activeDungeon?.title.includes('Asalto Semanal');
      const currentUser = useUserStore.getState().user;

      if (currentUser?.uid) {
        await StreakEngine.recordRoutineCompleted(
          currentUser.uid,
          activeDungeon?.title || 'Mazmorra CORTEX',
          xpReward,
          'dungeon'
        );
      }

      if (isBossRaid && currentUser?.uid) {
        const routineSnapshot = (activeDungeon?.circuit || currentBoss.circuit).map((ex) => ({
          id: ex.id,
          name: ex.name,
          targetCount: ex.targetCount,
          repsLabel: ex.repsLabel,
          muscles: ex.muscles,
          sets: ex.sets,
          xpReward: ex.xpReward,
        }));

        await recordBossDefeat(
          currentBoss.id,
          currentUser.uid,
          routineSnapshot,
          currentUser.level || 1
        );

        await extractShadow(currentBoss.id, currentUser.uid);

        setLastDefeatedBossInfo({
          name: currentBoss.name,
          title: currentBoss.title,
          rank: currentBoss.rankBadge || 'RANGO S',
          imageUrl: currentBoss.imageUrl,
          xpReward: xpReward,
        });

        Haptics.triumph();
        SoundEffects.playLevelUp();
        setShowBossVictoryShareModal(true);
      } else {
        Haptics.triumph();
        useToastStore.getState().showSystemToast({
          tag: '[ MAZMORRA CONQUISTADA ]',
          title: `+${xpReward} EXP obtenidos`,
          tone: 'gold',
        });
      }
    } finally {
      completingDungeonRef.current = false;
    }
  };

  const handleStartBossRaid = () => {
    if (!bossCountdown.isAvailable) {
      Haptics.warning();
      Alert.alert(
        'Portal de Asalto Sellado ⏳',
        `El combate contra ${currentBoss.name} sólo se desbloquea los sábados y domingos.\n\n${bossCountdown.label}: ${bossCountdown.formatted}.\n\n¡Nueva semana, nueva oportunidad! Calibra tu fuerza en las directivas diarias de lunes a viernes y prepárate.`
      );
      return;
    }
    const effectiveEquipment = bossCombatEnv === 'home' ? ['none'] : (user?.equipment || ['gym']);
    const userProfile = {
      fitnessLevel: user?.fitnessLevel || 'beginner',
      level: user?.level || 1,
      equipment: effectiveEquipment,
      weight: user?.weight,
      height: user?.height,
      kneeFriendly: user?.kneeFriendly,
    };
    const validatedCircuit = adaptCircuitForUser(currentBoss.circuit, userProfile);
    const bossData: CustomCircuitData = {
      title: `Asalto Semanal: ${currentBoss.name}`,
      subtitle: `${currentBoss.title} • ${bossCombatEnv === 'home' ? '🏠 Modo En Casa (Calistenia)' : '🏟️ Modo Gimnasio'}`,
      duration: 30,
      xpReward: currentBoss.xpReward,
      circuit: validatedCircuit,
      emoji: currentBoss.emoji,
    };
    setDungeonCircuit(bossData);
    setShowDungeonModal(true);
    Haptics.heavy();
  };

  const applySelectPlan = async (plan: TrainingPlan) => {
    await setActivePlan(plan.id, true);
    const isRoutineDoneToday = usePlanStore.getState().isTodayRoutineCompleted();

    if (isRoutineDoneToday) {
      setPendingRestPlan(plan);
      setPendingRestDayNumber(1);
      setShowRestAdvisoryModal(true);
    } else {
      useToastStore.getState().showSystemToast({
        tag: '[ DIRECTIVA ASIGNADA ]',
        title: plan.title,
        subtitle: 'Protocolo de combate activo',
        tone: 'cyan',
      });
    }
  };

  const handleSelectPlan = async (plan: TrainingPlan, isLocked?: boolean) => {
    if (isLocked) {
      Haptics.warning();
      useToastStore.getState().showSystemToast({
        tag: '[ RANGO INSUFICIENTE ]',
        title: 'Sube a Rango C para desbloquear este programa',
        tone: 'danger',
      });
      return;
    }

    if (
      activePlan &&
      activePlan.id !== plan.id &&
      activePlan.daysSchedule.length > 1 &&
      completedDayNumbers.length > 0 &&
      !isCurrentPlanCompleted()
    ) {
      Alert.alert(
        '¿Cambiar plan en curso?',
        `Llevas ${completedDayNumbers.length}/${activePlan.daysSchedule.length} días en "${activePlan.title}". Cambiar al nuevo plan reiniciará el avance del ciclo actual.`,
        [
          { text: 'Mantener actual', style: 'cancel' },
          { text: 'Sí, cambiar plan', onPress: () => applySelectPlan(plan) },
        ]
      );
      return;
    }

    await applySelectPlan(plan);
  };

  const handleSelectPlanAndStart = async (plan: TrainingPlan) => {
    await setActivePlan(plan.id, true);
    setCircuitAutoStart(true);
    handleOpenCircuit(1, true);
  };

  const handleRecalibrate = async (focus: RecalibrationFocus) => {
    setIsRecalibrating(true);
    Haptics.medium();
    SoundEffects.playLevelUp();
    try {
      const updated =
        focus === 'auto'
          ? await CortexDirective.resetToAutonomous(user)
          : await CortexDirective.recalibrateDailyDirective(user, focus);
      setCortexDirectives(updated);
      await setActivePlan(updated.dailyPlan.id, true);
      setShowRecalibrateModal(false);
      useToastStore.getState().showSystemToast({
        tag: '[ DIRECTIVA RECALIBRADA ]',
        title: updated.dailyPlan.title,
        tone: 'cyan',
      });
    } catch (e) {
      console.warn('Error recalibrando directiva:', e);
    } finally {
      setIsRecalibrating(false);
    }
  };

  const handleToggleDayComplete = async (
    dayNumber: number,
    xpReward: number,
    primaryStat?: HunterStatKey
  ) => {
    if (togglingDayRef.current || completedDayNumbers.includes(dayNumber)) return;
    togglingDayRef.current = true;
    try {
      const res = await completePlanDay(dayNumber, primaryStat || 'strength');
      if (res.isPlanFullyCompleted && activePlan) {
        setCompletedModalPlan(activePlan);
        setShowPlanCompletedModal(true);
      } else {
        useToastStore.getState().showSystemToast({
          tag: '[ DÍA CONQUISTADO ]',
          title: `+${xpReward} XP sumados a tu progreso`,
          tone: 'emerald',
        });
      }
    } finally {
      togglingDayRef.current = false;
    }
  };

  const userAdaptationProfile = useMemo(
    () => ({
      fitnessLevel: user?.fitnessLevel || 'beginner',
      level: user?.level || 1,
      totalXP: user?.totalXP,
      rank: user?.rank,
      equipment: user?.equipment || ['none'],
      weight: user?.weight,
      height: user?.height,
      kneeFriendly: user?.kneeFriendly,
    }),
    [
      user?.fitnessLevel,
      user?.level,
      user?.totalXP,
      user?.rank,
      user?.equipment,
      user?.weight,
      user?.height,
      user?.kneeFriendly,
    ]
  );

  const adaptedPlans = useMemo(() => {
    return getAdaptedPlansForUser(TRAINING_PLANS, userAdaptationProfile);
  }, [userAdaptationProfile]);

  const filteredPlans: AdaptedTrainingPlan[] = useMemo(() => {
    return selectedPlanCategory === 'all'
      ? adaptedPlans
      : adaptedPlans.filter((p: AdaptedTrainingPlan) => p.type === selectedPlanCategory);
  }, [adaptedPlans, selectedPlanCategory]);

  const displayedPlans: AdaptedTrainingPlan[] = useMemo(() => {
    return catalogExpanded ? filteredPlans : filteredPlans.slice(0, 3);
  }, [filteredPlans, catalogExpanded]);

  const bossShadowPreview = useMemo(
    () => getBossShadowPreview(currentBoss.id, currentBoss.name),
    [currentBoss.id, currentBoss.name]
  );

  const formatAlarmTime = (h: number, m: number) =>
    `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;

  // Próximo día pendiente en el plan activo
  const nextPendingDay = activePlan
    ? activePlan.daysSchedule.find((d) => !completedDayNumbers.includes(d.dayNumber)) ||
      activePlan.daysSchedule[0]
    : null;

  const isCurrentDayDone = nextPendingDay
    ? completedDayNumbers.includes(nextPendingDay.dayNumber)
    : false;

  const handleOpenCircuit = (dayNum?: number, forceStart?: boolean, autoStart = true) => {
    const targetDay = dayNum ?? (nextPendingDay?.dayNumber || 1);
    const isDayAlreadyDone = completedDayNumbers.includes(targetDay);
    const isRoutineDoneToday = usePlanStore.getState().isTodayRoutineCompleted();

    // Si ya completó una rutina hoy y este circuito aún no está completado,
    // advertir sobre la importancia del descanso fisiológico salvo que el usuario fuerce el inicio
    if (!forceStart && isRoutineDoneToday && !isDayAlreadyDone) {
      setPendingRestDayNumber(targetDay);
      setPendingRestPlan(activePlan || null);
      setShowRestAdvisoryModal(true);
      return;
    }

    setCircuitAutoStart(autoStart);
    setCircuitDayNumber(targetDay);
    setShowCircuitModal(true);
  };

  const handleStartTomorrow = () => {
    setShowRestAdvisoryModal(false);
    Alert.alert(
      'Descanso y Asimilación 🛡️',
      `Sabia decisión. Tu cuerpo asimilará el estímulo de hoy y mañana tendrás la energía al 100% para iniciar el Día ${pendingRestDayNumber} de "${pendingRestPlan?.title || activePlan?.title}".`
    );
  };

  const handleStartAnyway = () => {
    setShowRestAdvisoryModal(false);
    handleOpenCircuit(pendingRestDayNumber, true);
  };

  const cyanGlow = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(0, 229, 255, 0.25)', 'rgba(0, 229, 255, 0.75)'],
  });

  const bossGlow = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(239, 68, 68, 0.35)', 'rgba(239, 68, 68, 0.9)'],
  });

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.05],
  });

  return (
    <SafeScreen style={styles.safe}>
      {/* Header del Sistema */}
      <View style={styles.header}>
        <View style={styles.headerSystemBadgeRow}>
          <Animated.View style={[styles.headerLiveDot, { transform: [{ scale: pulseScale }] }]} />
          <Text style={styles.headerSystemTag}>Mazmorras & Directivas</Text>
          <Text style={styles.headerRankSubTag}>EL SISTEMA</Text>
        </View>
        <Text style={styles.headerTitle}>Puertas de Combate</Text>
        <Text style={styles.headerSubtitle}>
          Planes progresivos, Jefe de Fin de Semana o Mazmorra Exprés con IA
        </Text>
      </View>

      {/* Switcher Táctico de 3 Segmentos: Planes | Jefe | IA Exprés */}
      <View style={styles.topTabs}>
        <TouchableOpacity
          style={[styles.topTabBtn, activeTab === 'plans' && styles.topTabBtnActive]}
          onPress={() => {
            Haptics.light();
            setActiveTab('plans');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="barbell-outline"
            size={15}
            color={activeTab === 'plans' ? Colors.text.inverse : Colors.text.muted}
          />
          <Text
            style={[styles.topTabText, activeTab === 'plans' && styles.topTabTextActive]}
            numberOfLines={1}
          >
            Planes
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.topTabBtn, activeTab === 'boss' && styles.topTabBtnActiveBoss]}
          onPress={() => {
            Haptics.light();
            setActiveTab('boss');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="skull-outline"
            size={15}
            color={activeTab === 'boss' ? '#FFFFFF' : Colors.text.muted}
          />
          <Text
            style={[styles.topTabText, activeTab === 'boss' && styles.topTabTextActiveBoss]}
            numberOfLines={1}
          >
            Jefe
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.topTabBtn, activeTab === 'express' && styles.topTabBtnActiveExpress]}
          onPress={() => {
            Haptics.light();
            setActiveTab('express');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="flash-outline"
            size={15}
            color={activeTab === 'express' ? Colors.text.inverse : Colors.text.muted}
          />
          <Text
            style={[styles.topTabText, activeTab === 'express' && styles.topTabTextActiveExpress]}
            numberOfLines={1}
          >
            IA Exprés
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView ref={mainScrollRef} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Banner de Calibración Smartwatch */}
        {isWatchConnected && watchBrandConfig && (
          <View style={[styles.smartwatchWorkoutBanner, { borderColor: watchBrandConfig.accentColor + '55' }]}>
            <View style={styles.smartwatchWorkoutBannerHeader}>
              <View style={styles.smartwatchWorkoutBadgeRow}>
                <Ionicons name="watch" size={14} color={watchBrandConfig.accentColor} />
                <Text style={[styles.smartwatchWorkoutBadgeText, { color: watchBrandConfig.accentColor }]}>
                  TELEMETRÍA {watchBrandConfig.name.toUpperCase()} ACTIVA
                </Text>
              </View>
              <Text style={styles.smartwatchWorkoutMetricsTag}>
                {watchMetrics.currentHeartRate} BPM • {watchMetrics.steps.toLocaleString()} pasos
              </Text>
            </View>

            <Text style={styles.smartwatchWorkoutTitle}>{adaptiveWorkout.title}</Text>
            <Text style={styles.smartwatchWorkoutDiagnosis} numberOfLines={2}>
              {adaptiveWorkout.cortexDiagnosis}
            </Text>

            <TouchableOpacity
              style={[styles.smartwatchWorkoutLaunchBtn, { backgroundColor: watchBrandConfig.accentColor }]}
              onPress={handleLaunchSmartwatchCircuit}
              activeOpacity={0.8}
            >
              <Ionicons name="play" size={14} color={Colors.text.inverse} />
              <Text style={styles.smartwatchWorkoutLaunchBtnText}>ENTRENAR RUTINA ASIGNADA</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= PESTAÑA 1: PLANES DE ENTRENAMIENTO ================= */}
        {activeTab === 'plans' && (
          <>
            {/* HERO CARD HOLOGRÁFICO: DIRECTIVA CORTEX DEL DÍA */}
            {cortexDirectives && (
              <View style={styles.cortexHeroBanner}>
                {/* Cabecera del Sistema */}
                <View style={styles.cortexHeroHeader}>
                  <View style={styles.cortexSystemBadge}>
                    <Animated.View style={[styles.headerLiveDot, { transform: [{ scale: pulseScale }] }]} />
                    <Text style={styles.cortexSystemTag}>
                      {cortexDirectives.systemTag}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.cortexRecalibratePill}
                    onPress={() => setShowRecalibrateModal(true)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="options-outline" size={13} color={Colors.brand.primary} />
                    <Text style={styles.cortexRecalibratePillText}>Re-calibrar</Text>
                  </TouchableOpacity>
                </View>

                {/* Título de la Directiva Prescrita */}
                <View style={styles.cortexHeroTitleRow}>
                  <View style={styles.cortexPlanEmojiBox}>
                    <Text style={{ fontSize: 24 }}>{cortexDirectives.dailyPlan.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cortexHeroTitle}>{cortexDirectives.dailyPlan.title}</Text>
                    <Text style={styles.cortexHeroSubtitle}>
                      {cortexDirectives.dailyPlan.subtitle} • {cortexDirectives.dailyPlan.durationLabel}
                    </Text>
                  </View>
                  <View style={styles.questRewardPill}>
                    <Text style={styles.questRewardPillText}>+{cortexDirectives.dailyPlan.totalXPReward} XP</Text>
                  </View>
                </View>

                {/* Cuadro de Diagnóstico CORTEX (Speech Bubble del Sistema IA) */}
                <View style={styles.cortexSpeechBox}>
                  <View style={styles.cortexSpeechHeader}>
                    <Ionicons name="hardware-chip" size={14} color={Colors.brand.primary} />
                    <Text style={styles.cortexSpeechSender}>CORTEX // DIAGNÓSTICO BIOMÉTRICO</Text>
                    {cortexDirectives.isCustomRecalibrated && (
                      <View style={styles.cortexOverriddenBadge}>
                        <Text style={styles.cortexOverriddenText}>CALIBRACIÓN MANUAL</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.cortexSpeechText}>
                    "{cortexDirectives.cortexDiagnosis}"
                  </Text>
                </View>

                {/* Cadena de Prescripción CORTEX: Diaria, Semanal, Mensual */}
                <View style={styles.cortexPrescriptionChain}>
                  <View style={styles.prescriptionStep}>
                    <Text style={styles.prescriptionStepLabel}>HOY (DIARIA)</Text>
                    <Text style={styles.prescriptionStepVal} numberOfLines={1}>
                      {cortexDirectives.dailyPlan.title.replace('Directiva Diaria: ', '')}
                    </Text>
                  </View>
                  <View style={styles.prescriptionDivider} />
                  <TouchableOpacity
                    style={styles.prescriptionStep}
                    onPress={() => handleSelectPlan(cortexDirectives.weeklyPlan)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.prescriptionStepLabel}>SEMANA (PPL)</Text>
                    <Text style={[styles.prescriptionStepVal, { color: Colors.brand.primary }]} numberOfLines={1}>
                      {cortexDirectives.weeklyPlan.title.replace('Protocolo Semanal: ', '')}
                    </Text>
                  </TouchableOpacity>
                  <View style={styles.prescriptionDivider} />
                  <TouchableOpacity
                    style={styles.prescriptionStep}
                    onPress={() => handleSelectPlan(cortexDirectives.monthlyPlan)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.prescriptionStepLabel}>MES (MESOCICLO)</Text>
                    <Text style={[styles.prescriptionStepVal, { color: '#F59E0B' }]} numberOfLines={1}>
                      {cortexDirectives.monthlyPlan.title.replace('Mesociclo: ', '')}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Botón de Lanzamiento Directo (1 Toque) */}
                <TouchableOpacity
                  style={styles.cortexLaunchBtn}
                  onPress={() => {
                    handleSelectPlanAndStart(cortexDirectives.dailyPlan);
                  }}
                  activeOpacity={0.85}
                >
                  <Ionicons name="flash" size={16} color={Colors.text.inverse} />
                  <Text style={styles.cortexLaunchBtnText}>INICIAR DIRECTIVA DE HOY ›</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Tarjeta Hero: Plan Activo (Multi-Día o Diario Seleccionado Manualmente) */}
            {activePlan &&
              (activePlan.daysSchedule.length > 1 ||
                isCurrentPlanCompleted() ||
                (cortexDirectives?.dailyPlan?.id && cortexDirectives.dailyPlan.id !== activePlan.id)) && (
              isCurrentPlanCompleted() ? (
                <View style={styles.conqueredPlanCard}>
                  {/* Header Conquistado */}
                  <View style={styles.conqueredHeaderRow}>
                    <View style={styles.conqueredTrophyBox}>
                      <Ionicons name="trophy" size={24} color="#F59E0B" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <View style={styles.conqueredPill}>
                          <Text style={styles.conqueredPillText}>PROGRAMA CONQUISTADO (100%)</Text>
                        </View>
                        <Text style={styles.conqueredDaysCount}>
                          {completedDayNumbers.length}/{activePlan.daysSchedule.length} DÍAS
                        </Text>
                      </View>
                      <Text style={styles.activePlanTitle}>{activePlan.emoji} {activePlan.title}</Text>
                    </View>
                  </View>

                  <Text style={styles.conqueredDesc}>
                    ¡Enhorabuena, Cazador! Has completado todos los ciclos de este plan táctico. Tu disciplina física y neuromuscular han evolucionado. CORTEX te recomienda seleccionar tu siguiente programa de entrenamiento para continuar tu ascenso.
                  </Text>

                  {/* Recomendación CORTEX del siguiente nivel */}
                  {getRecommendedNextPlan() && getRecommendedNextPlan()?.id !== activePlan.id && (
                    <View style={styles.cortexNextPlanBox}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="compass" size={14} color="#10B981" />
                        <Text style={styles.cortexNextPlanLabel}>SIGUIENTE NIVEL RECOMENDADO:</Text>
                      </View>
                      <Text style={styles.cortexNextPlanTitle}>
                        {getRecommendedNextPlan()?.emoji} {getRecommendedNextPlan()?.title} • {getRecommendedNextPlan()?.difficulty}
                      </Text>
                      <TouchableOpacity
                        style={styles.selectNewPlanBtn}
                        onPress={() => handleSelectPlan(getRecommendedNextPlan()!)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="play" size={15} color={Colors.text.inverse} />
                        <Text style={styles.selectNewPlanBtnText}>
                          Comenzar Siguiente Programa ›
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Acciones del Plan Conquistado */}
                  <View style={styles.conqueredActionsRow}>
                    <TouchableOpacity
                      style={styles.browseCatalogBtn}
                      onPress={() => {
                        setCatalogExpanded(true);
                        mainScrollRef.current?.scrollTo({ y: 420, animated: true });
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list" size={16} color={Colors.brand.primary} />
                      <Text style={styles.browseCatalogBtnText}>Ver Catálogo de Planes</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.repeatCycleBtn}
                      onPress={async () => {
                        await resetCurrentPlanProgress();
                        Alert.alert('Ciclo Reiniciado 🔄', `Puedes volver a realizar los días de "${activePlan.title}".`);
                      }}
                      activeOpacity={0.75}
                    >
                      <Ionicons name="refresh" size={15} color="#98A2B3" />
                      <Text style={styles.repeatCycleBtnText}>Repetir Ciclo</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
              <Animated.View style={[styles.activePlanCard, { borderColor: cyanGlow }]}>
                {/* Header de la Tarjeta del Plan */}
                <View style={styles.activePlanTopRow}>
                  <TouchableOpacity
                    style={{ flex: 1 }}
                    onPress={() => handleOpenCircuit()}
                    activeOpacity={0.75}
                  >
                    <View style={styles.activePlanBadgeRow}>
                      <View style={styles.planTitleIconBox}>
                        <Ionicons name="shield-checkmark" size={17} color={Colors.brand.primary} />
                      </View>
                      <View style={styles.activeStatusPill}>
                        <View style={styles.pulseDot} />
                        <Text style={styles.activeStatusText}>PLAN EN CURSO</Text>
                      </View>
                      <View style={styles.questProgressBadge}>
                        <Text style={styles.questProgressText}>
                          {completedDayNumbers.length}/{activePlan.daysSchedule.length} DÍAS
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.activePlanTitle}>{activePlan.emoji} {activePlan.title}</Text>
                    <Text style={styles.activePlanTapHint}>
                      Toca para entrenar hoy ›
                    </Text>
                  </TouchableOpacity>

                  {/* Acceso Rápido a Alarma */}
                  <TouchableOpacity
                    style={styles.alarmPillBtn}
                    onPress={() => setShowAlarmModal(true)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="alarm-outline" size={15} color={Colors.brand.primary} />
                    <Text style={styles.alarmPillText}>
                      {alarmSettings.enabled
                        ? formatAlarmTime(alarmSettings.hour, alarmSettings.minute)
                        : 'Alarma'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Barra de Progreso Segmentada (Estilo Misiones Diarias) */}
                <View style={styles.segmentedProgressBar}>
                  {activePlan.daysSchedule.map((d, idx) => {
                    const isDone = completedDayNumbers.includes(d.dayNumber);
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.progressSegment,
                          isDone && styles.progressSegmentDone,
                        ]}
                      />
                    );
                  })}
                </View>

                {/* Siguiente Día de Entrenamiento (Circuito) */}
                {nextPendingDay && (
                  <View style={styles.nextDayBox}>
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      onPress={() => handleOpenCircuit(nextPendingDay.dayNumber)}
                      activeOpacity={0.75}
                    >
                      {/* Badges de Calibración de Cazador */}
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                        <View style={styles.hunterTelemetryPillCyan}>
                          <Text style={styles.hunterTelemetryTextCyan}>
                            {user?.fitnessLevel === 'beginner' ? '🔰 PRINCIPIANTE' : user?.fitnessLevel === 'advanced' ? '👑 AVANZADO' : '⚡ INTERMEDIO'}
                          </Text>
                        </View>
                        <View style={styles.hunterTelemetryPillPurple}>
                          <Text style={styles.hunterTelemetryTextPurple}>
                            {user?.equipment?.includes('gym') ? '🏟️ GIMNASIO' : user?.equipment?.includes('dumbbells') || user?.equipment?.includes('barbell') ? '🏋️ MANCUERNAS' : '🏠 PESO CORPORAL'}
                          </Text>
                        </View>
                        <View style={styles.hunterTelemetryPillGreen}>
                          <Text style={styles.hunterTelemetryTextGreen}>
                            NIVEL {user?.level || 1}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.nextDayHeaderRow}>
                        <Text style={styles.nextDayHeader}>
                          Cámara Actual: Día {nextPendingDay.dayNumber}
                        </Text>
                        <Text style={styles.stationsBadge}>
                          {nextPendingDay.exercisesCount} Estaciones
                        </Text>
                      </View>
                      <Text style={styles.nextDayTitle}>{nextPendingDay.title}</Text>
                      <Text style={styles.nextDayFocus}>
                        {nextPendingDay.focus} • {nextPendingDay.duration} min
                      </Text>
                    </TouchableOpacity>

                    <View style={styles.nextDayActionsRow}>
                      <TouchableOpacity
                        style={styles.startCircuitBtn}
                        onPress={() => handleOpenCircuit(nextPendingDay.dayNumber, false, true)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="play" size={15} color={Colors.text.inverse} />
                        <Text style={styles.startCircuitBtnText}>
                          {isCurrentDayDone ? 'Repetir Hoy' : 'Entrenar Ahora'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.completeDayBtn,
                          isCurrentDayDone && styles.completeDayBtnDone,
                        ]}
                        onPress={() =>
                          handleToggleDayComplete(nextPendingDay.dayNumber, nextPendingDay.xpReward)
                        }
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={isCurrentDayDone ? 'checkmark-circle' : 'checkmark'}
                          size={16}
                          color={isCurrentDayDone ? '#10B981' : '#FFFFFF'}
                        />
                        <Text
                          style={[
                            styles.completeDayBtnText,
                            isCurrentDayDone && styles.completeDayBtnTextDone,
                          ]}
                        >
                          {isCurrentDayDone ? '✓' : `+${nextPendingDay.xpReward} XP`}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Botón desplegable para ver lista de días si se desea */}
                <TouchableOpacity
                  style={styles.toggleDaysBtn}
                  onPress={() => setShowAllDays(!showAllDays)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.toggleDaysText}>
                    {showAllDays ? 'Ocultar Calendario Completo ▲' : `Ver los ${activePlan.daysSchedule.length} Días del Plan ▼`}
                  </Text>
                </TouchableOpacity>

                {showAllDays && (
                  <View style={styles.allDaysList}>
                    {activePlan.daysSchedule.map((d) => {
                      const done = completedDayNumbers.includes(d.dayNumber);
                      return (
                        <TouchableOpacity
                          key={d.dayNumber}
                          style={[styles.miniDayCard, done && styles.miniDayCardDone]}
                          onPress={() => handleOpenCircuit(d.dayNumber)}
                          activeOpacity={0.75}
                        >
                          {/* Botón Indicador de Check idéntico a Misiones Diarias */}
                          <TouchableOpacity
                            style={[styles.miniCheckButton, done && styles.miniCheckButtonDone]}
                            onPress={(e) => {
                              e.stopPropagation?.();
                              handleToggleDayComplete(d.dayNumber, d.xpReward);
                            }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            activeOpacity={0.7}
                          >
                            {done ? (
                              <Ionicons name="checkmark" size={16} color={Colors.text.inverse} />
                            ) : (
                              <View style={styles.miniCheckInnerRing} />
                            )}
                          </TouchableOpacity>

                          {/* Icono Táctico del Día */}
                          <View style={styles.miniDayIconBox}>
                            <Text style={styles.miniDayIconText}>D{d.dayNumber}</Text>
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text
                              style={[styles.miniDayName, done && styles.miniDayNameDone]}
                              numberOfLines={1}
                            >
                              {d.title}
                            </Text>
                            <Text style={styles.miniDaySub} numberOfLines={1}>
                              {d.focus} • {d.duration} min • {d.exercisesCount} Est.
                            </Text>
                          </View>

                          {/* Píldora de Recompensa de EXP idéntica a Misiones Diarias */}
                          <View style={[styles.questRewardPill, done && styles.questRewardPillDone]}>
                            <Text style={[styles.questRewardPillText, done && styles.questRewardPillTextDone]}>
                              {done ? `✓ +${d.xpReward} XP` : `+${d.xpReward} XP`}
                            </Text>
                          </View>

                          <Ionicons name="chevron-forward" size={14} color={Colors.text.muted} />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </Animated.View>
            )
          )}

            {/* Cabecera de Planes Recomendados */}
            <View style={styles.catalogSectionHeader}>
              <View style={styles.catalogTitleRow}>
                <Ionicons name="layers" size={17} color={Colors.brand.primary} />
                <Text style={styles.catalogTitleText}>Planes Recomendados</Text>
                <View style={styles.catalogCountBadge}>
                  <Text style={styles.catalogCountBadgeText}>
                    {catalogExpanded ? `${filteredPlans.length} RUTINAS` : `TOP 3 DE ${filteredPlans.length}`}
                  </Text>
                </View>
              </View>
              <Text style={styles.catalogSubtitleText}>
                Calibrados automáticamente a tu nivel y equipamiento actual
              </Text>
            </View>

            {/* Categorías de Filtro Rápidas con Scroll Horizontal */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryPillsScroll}
            >
              {[
                { id: 'all', label: `Todos (${TRAINING_PLANS.length})` },
                { id: 'daily', label: `Diarios ⚡ (${TRAINING_PLANS.filter((p) => p.type === 'daily').length})` },
                { id: 'weekly', label: `Semanales 🛡️ (${TRAINING_PLANS.filter((p) => p.type === 'weekly').length})` },
                { id: 'monthly', label: `Mensuales 👑 (${TRAINING_PLANS.filter((p) => p.type === 'monthly').length})` },
              ].map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.catPill,
                    selectedPlanCategory === cat.id && styles.catPillActive,
                  ]}
                  onPress={() => setSelectedPlanCategory(cat.id as any)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.catPillText,
                      selectedPlanCategory === cat.id && styles.catPillTextActive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Top 3 Recomendados o Catálogo Expandido */}
            <View style={styles.plansList}>
              {displayedPlans.map((plan: AdaptedTrainingPlan) => {
                const isActive = activePlanId === plan.id;

                return (
                  <View key={plan.id} style={[styles.planCardItem, isActive && styles.planCardItemActive]}>
                    {/* Distintivo de Calibración de Rango y Salud Articular */}
                    {plan.statusBadge && (
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          alignSelf: 'flex-start',
                          borderWidth: 1,
                          borderColor: plan.statusBadge.borderColor,
                          backgroundColor: plan.statusBadge.bgColor,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 6,
                          marginBottom: 8,
                        }}
                      >
                        <Text
                          style={{
                            color: plan.statusBadge.color,
                            fontSize: 11,
                            fontFamily: Fonts.extrabold,
                            letterSpacing: 0.4,
                          }}
                        >
                          {plan.statusBadge.text}
                        </Text>
                      </View>
                    )}

                    <View style={styles.planCardHeaderRow}>
                      <View style={styles.planItemEmojiBox}>
                        <Text style={styles.planEmoji}>{plan.emoji}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.planTitle}>{plan.title}</Text>
                        <Text style={styles.planSub}>{plan.subtitle}</Text>
                      </View>
                      <View style={[styles.attrBadge, { borderColor: plan.attributeColor, backgroundColor: plan.attributeColor + '18' }]}>
                        <Text style={[styles.attrBadgeText, { color: plan.attributeColor }]}>
                          {plan.targetAttribute}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.planDesc} numberOfLines={2}>
                      {plan.description}
                    </Text>

                    <View style={styles.planFooterRow}>
                      <View style={styles.metaBadge}>
                        <Ionicons name="time-outline" size={13} color="#94A3B8" />
                        <Text style={styles.metaBadgeText}>{plan.durationLabel}</Text>
                      </View>
                      <View style={styles.metaBadge}>
                        <Text style={styles.metaBadgeText}>{plan.difficulty}</Text>
                      </View>
                      <View style={styles.questRewardPill}>
                        <Text style={styles.questRewardPillText}>+{plan.scaledTotalXP || plan.totalXPReward} XP</Text>
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.selectBtn,
                          isActive && styles.selectBtnActive,
                          plan.statusBadge?.isLocked && { opacity: 0.55 },
                        ]}
                        onPress={() => handleSelectPlan(plan, plan.statusBadge?.isLocked)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.selectBtnText, isActive && styles.selectBtnTextActive]}>
                          {plan.statusBadge?.isLocked
                            ? '🔒 Bloqueado'
                            : isActive
                            ? '✓ En Curso'
                            : 'Activar Plan'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>

            {filteredPlans.length > 3 && (
              <TouchableOpacity
                style={styles.catalogExpandBtn}
                onPress={() => {
                  Haptics.light();
                  setCatalogExpanded((prev) => !prev);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={catalogExpanded ? 'chevron-up' : 'grid-outline'}
                  size={15}
                  color={Colors.brand.primary}
                />
                <Text style={styles.catalogExpandBtnText}>
                  {catalogExpanded
                    ? 'Contraer catálogo ▲'
                    : `Explorar catálogo completo (${filteredPlans.length}) ▼`}
                </Text>
              </TouchableOpacity>
            )}

            {/* Acceso a Recuperación Táctica */}
            <TouchableOpacity
              style={styles.recoveryCardBtn}
              onPress={() => {
                Haptics.light();
                setShowRecoveryModal(true);
              }}
              activeOpacity={0.8}
            >
              <View style={styles.recoveryCardIconBox}>
                <Ionicons name="body-outline" size={20} color="#10B981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.recoveryCardTitle}>Protocolo de Recuperación Táctica</Text>
                <Text style={styles.recoveryCardSub}>
                  6 estaciones de estiramiento y calma neural • +25 XP Vitalidad
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#10B981" />
            </TouchableOpacity>
          </>
        )}

        {/* ================= PESTAÑA 2: JEFE SEMANAL & SOMBRAS ================= */}
        {activeTab === 'boss' && (
          <View style={styles.dungeonContainer}>
            {/* Acceso Rápido al Ejército de Sombras */}
            <TouchableOpacity
              style={styles.shadowArmyBanner}
              onPress={() => {
                Haptics.medium();
                setShowShadowArmyModal(true);
              }}
              activeOpacity={0.8}
            >
              <View style={styles.shadowArmyBannerIcon}>
                <Ionicons name="skull" size={20} color={Colors.brand.secondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.shadowArmyBannerTitle}>Ejército de Sombras Extraído</Text>
                <Text style={styles.shadowArmyBannerSub}>
                  {soldiers.length > 0
                    ? `${soldiers.length} Monarcas reclutados • Pulsa para equipar Comandante`
                    : 'Vence jefes para extraer sus sombras y activar bonificaciones reales'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.brand.secondary} />
            </TouchableOpacity>

            {/* Tarjeta Hero: Asalto de Mazmorra Semanal (Modo Red Gate / Monarca) */}
            <Animated.View
              style={[
                styles.bossCard,
                {
                  borderColor: bossCountdown.isAvailable ? bossGlow : 'rgba(245, 158, 11, 0.4)',
                },
              ]}
            >
              <View style={styles.bossBadgeRow}>
                <View
                  style={[
                    styles.bossTag,
                    {
                      backgroundColor: isBossDefeatedThisWeek
                        ? 'rgba(16, 185, 129, 0.2)'
                        : bossCountdown.isAvailable
                        ? 'rgba(239, 68, 68, 0.2)'
                        : 'rgba(245, 158, 11, 0.2)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.bossTagText,
                      {
                        color: isBossDefeatedThisWeek
                          ? '#10B981'
                          : bossCountdown.isAvailable
                          ? '#EF4444'
                          : '#F59E0B',
                      },
                    ]}
                  >
                    {isAllBossesDefeated()
                      ? '👑 TODOS LOS MONARCAS DERROTADOS'
                      : isBossDefeatedThisWeek
                      ? `👑 JEFE DERROTADO • ESCALÓN ${bossStepNumber}/${WEEKLY_BOSSES.length}`
                      : bossCountdown.isAvailable
                      ? `🚨 PUERTA ROJA: ESCALÓN ${bossStepNumber}/${WEEKLY_BOSSES.length}`
                      : `🔒 ESCALÓN ${bossStepNumber}/${WEEKLY_BOSSES.length} (FIN DE SEMANA)`}
                  </Text>
                </View>
                <View style={styles.bossRewardBadge}>
                  <Ionicons name="trophy" size={13} color="#F59E0B" />
                  <Text style={styles.bossRewardText}>+{currentBoss.xpReward} XP</Text>
                </View>
              </View>

              <View style={styles.bossHeader}>
                <View
                  style={[
                    styles.bossAvatarCircle,
                    {
                      borderColor: bossCountdown.isAvailable ? currentBoss.color : '#F59E0B',
                    },
                  ]}
                >
                  <Text style={styles.bossEmoji}>{currentBoss.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bossName}>{currentBoss.name}</Text>
                  <Text style={styles.bossTitle}>{currentBoss.title}</Text>
                </View>
              </View>

              {/* Caja de Contador en Tiempo Real */}
              <View style={styles.bossCountdownBox}>
                <View style={styles.bossCountdownHeader}>
                  <Ionicons
                    name={bossCountdown.isAvailable ? 'flash' : 'hourglass-outline'}
                    size={14}
                    color={bossCountdown.isAvailable ? currentBoss.color : '#F59E0B'}
                  />
                  <Text style={styles.bossCountdownLabel}>{bossCountdown.label}</Text>
                </View>
                <Text
                  style={[
                    styles.bossCountdownClock,
                    { color: bossCountdown.isAvailable ? '#FFFFFF' : '#F59E0B' },
                  ]}
                >
                  {bossCountdown.formatted}
                </Text>
                <Text style={styles.bossCountdownSub}>
                  {bossCountdown.isAvailable
                    ? '⚡ Portal abierto hasta el Domingo 23:59:59'
                    : '🛡️ Disponible exclusivamente Sábado y Domingo'}
                </Text>
              </View>

              {/* Barra de Vida del Jefe */}
              <View style={styles.bossHpContainer}>
                <View style={styles.bossHpRow}>
                  <Text style={styles.bossHpLabel}>PUNTOS DE ARMADURA / VIDA</Text>
                  <Text
                    style={[
                      styles.bossHpValue,
                      { color: bossCountdown.isAvailable ? currentBoss.color : '#94A3B8' },
                    ]}
                  >
                    {isBossDefeatedThisWeek ? '0' : currentBoss.totalHP} / {currentBoss.totalHP} HP
                  </Text>
                </View>
                <View style={styles.bossHpTrack}>
                  <View
                    style={[
                      styles.bossHpFill,
                      {
                        backgroundColor: isBossDefeatedThisWeek
                          ? '#10B981'
                          : bossCountdown.isAvailable
                          ? currentBoss.color
                          : '#6E7787',
                        width: isBossDefeatedThisWeek ? '0%' : '100%',
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.bossLoreBox}>
                <Ionicons name="chatbubble-ellipses-outline" size={14} color={Colors.text.muted} style={{ marginBottom: 2 }} />
                <Text style={styles.bossLore}>{currentBoss.lore}</Text>
              </View>

              {/* Mensaje motivacional */}
              {!bossCountdown.isAvailable && (
                <View style={styles.newWeekOpportunityCard}>
                  <Ionicons name="sparkles" size={16} color={Colors.brand.primary} />
                  <Text style={styles.newWeekOpportunityText}>
                    <Text style={{ fontFamily: Fonts.bold, color: '#FFFFFF' }}>
                      Nueva semana, nueva oportunidad ⚔️.{' '}
                    </Text>
                    El portal de asalto se regenera de lunes a viernes. Prepárate completando tus directivas para cuando el Monarca emerja este sábado.
                  </Text>
                </View>
              )}

              {/* Vista previa exacta de la Sombra & Buff desbloqueable */}
              <View style={styles.bossShadowRewardBox}>
                <View style={styles.bossShadowRewardTop}>
                  <Ionicons name="skull-outline" size={14} color={Colors.brand.secondary} />
                  <Text style={styles.bossShadowRewardTag}>
                    EXTRACCIÓN DE SOMBRA AL DERROTARLO • {bossShadowPreview.grade.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.bossShadowRewardTitle}>
                  {bossShadowPreview.shadowTitle}
                </Text>
                <Text style={styles.bossShadowRewardDesc}>
                  ⚡ Buff desbloqueable: {bossShadowPreview.desc}
                </Text>
              </View>

              {isBossDefeatedThisWeek && (
                <View style={styles.bossDefeatedBanner}>
                  <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                  <Text style={styles.bossDefeatedBannerText}>
                    ¡Asalto de fin de semana superado con honores! +{currentBoss.xpReward} XP y sombra asegurada.
                  </Text>
                </View>
              )}

              {/* Selector Táctico de Entorno de Asalto (Casa vs Gimnasio) */}
              <View style={styles.bossLocationContainer}>
                <View style={styles.bossLocationHeaderRow}>
                  <Ionicons name="location-outline" size={13} color={Colors.brand.primary} />
                  <Text style={styles.bossLocationHeaderTitle}>
                    ENTORNO DE ASALTO • {bossCombatEnv === 'home' ? '🏠 CALISTENIA EN CASA' : '🏟️ MODO GIMNASIO'}
                  </Text>
                </View>

                <View style={styles.bossLocationSwitcherRow}>
                  <TouchableOpacity
                    style={[
                      styles.bossLocationTab,
                      bossCombatEnv === 'home' && styles.bossLocationTabActive,
                    ]}
                    onPress={async () => {
                      setBossCombatEnv('home');
                      Haptics.light();
                      await useUserStore.getState().updateProfile({ bossCombatLocation: 'home' });
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.bossLocationTabEmoji}>🏠</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.bossLocationTabText, bossCombatEnv === 'home' && styles.bossLocationTabTextActive]}>
                        En Casa (Sin Equipo)
                      </Text>
                      <Text style={styles.bossLocationTabSub}>
                        Gimnasio cerrado fines de semana
                      </Text>
                    </View>
                    {bossCombatEnv === 'home' && (
                      <Ionicons name="checkmark-circle" size={15} color={Colors.brand.primary} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.bossLocationTab,
                      bossCombatEnv === 'gym' && styles.bossLocationTabActive,
                    ]}
                    onPress={async () => {
                      setBossCombatEnv('gym');
                      Haptics.light();
                      await useUserStore.getState().updateProfile({ bossCombatLocation: 'gym' });
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.bossLocationTabEmoji}>🏟️</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.bossLocationTabText, bossCombatEnv === 'gym' && styles.bossLocationTabTextActive]}>
                        Modo Gimnasio
                      </Text>
                      <Text style={styles.bossLocationTabSub}>
                        Barras, poleas y mancuernas
                      </Text>
                    </View>
                    {bossCombatEnv === 'gym' && (
                      <Ionicons name="checkmark-circle" size={15} color={Colors.brand.primary} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.bossStationsRow}>
                <Ionicons name="shield-checkmark-outline" size={14} color={Colors.brand.primary} />
                <Text style={styles.bossStationsText}>
                  5 Estaciones de Asalto • Cadencia Biomecánica Estricta
                </Text>
              </View>

              {/* Botón de Asalto Dinámico */}
              {isAllBossesDefeated() ? (
                <View style={{ gap: 8 }}>
                  <View style={styles.bossDefeatedButton}>
                    <Ionicons name="trophy" size={18} color="#FFD700" />
                    <Text style={[styles.bossDefeatedButtonText, { color: '#FFD700' }]}>
                      ¡TODOS LOS MONARCAS DERROTADOS!
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.bossBattleBtn, { backgroundColor: Colors.brand.primary }]}
                    onPress={() => {
                      Alert.alert(
                        'Reiniciar Escalera de Monarcas',
                        '¿Deseas reiniciar la progresión para volver a desafiar a Igris y toda la escalera en Modo Prestigio?',
                        [
                          { text: 'Cancelar', style: 'cancel' },
                          {
                            text: 'Reiniciar Escalera',
                            style: 'destructive',
                            onPress: () => {
                              if (user?.uid) resetBossProgress(user.uid);
                            },
                          },
                        ]
                      );
                    }}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="refresh" size={18} color={Colors.text.inverse} />
                    <Text style={styles.bossBattleBtnText}>REINICIAR ESCALERA (MODO PRESTIGIO)</Text>
                  </TouchableOpacity>
                </View>
              ) : isBossDefeatedThisWeek ? (
                <View style={styles.bossDefeatedButton}>
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                  <Text style={styles.bossDefeatedButtonText}>MONARCA DERROTADO • ACCESO AL SIGUIENTE NIVEL</Text>
                </View>
              ) : bossCountdown.isAvailable ? (
                <TouchableOpacity
                  style={[styles.bossBattleBtn, { backgroundColor: currentBoss.color }]}
                  onPress={handleStartBossRaid}
                  activeOpacity={0.85}
                >
                  <Ionicons name="skull" size={18} color={getContrastTextColor(currentBoss.color)} />
                  <Text
                    style={[
                      styles.bossBattleBtnText,
                      { color: getContrastTextColor(currentBoss.color) },
                    ]}
                  >
                    DESAFIAR AL MONARCA DE MAZMORRA
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.bossLockedBtn}
                  onPress={handleStartBossRaid}
                  activeOpacity={0.8}
                >
                  <Ionicons name="lock-closed" size={16} color="#98A2B3" />
                  <Text style={styles.bossLockedBtnText}>
                    DESBLOQUEO EN {bossCountdown.formatted}
                  </Text>
                </TouchableOpacity>
              )}
            </Animated.View>
          </View>
        )}

        {/* ================= PESTAÑA 3: IA EXPRÉS ================= */}
        {activeTab === 'express' && (
          <View style={styles.dungeonContainer}>
            <View style={styles.dungeonIntroCard}>
              <View style={styles.dungeonTitleRow}>
                <View style={styles.dungeonTitleWrapper}>
                  <View style={styles.questsTitleIconBox}>
                    <Ionicons name="flash" size={16} color={Colors.brand.primary} />
                  </View>
                  <Text style={styles.dungeonTitle}>Mazmorra Instantánea</Text>
                </View>
                <TouchableOpacity
                  style={isUnlimited ? styles.dungeonManaBadgeUnlimited : styles.dungeonManaBadgeStandard}
                  onPress={() => setShowKeyModal(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={isUnlimited ? 'key' : 'flash'}
                    size={11}
                    color={isUnlimited ? '#F59E0B' : Colors.brand.primary}
                  />
                  <Text
                    style={
                      isUnlimited
                        ? styles.dungeonManaBadgeUnlimitedText
                        : styles.dungeonManaBadgeStandardText
                    }
                  >
                    {isUnlimited ? 'ILIMITADO' : `${dailyManaRemaining}/5 MANÁ`}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.dungeonSubtitle}>
                Elige tu enfoque y CORTEX lanzará un circuito directo adaptado a tu equipo
              </Text>

              {/* Selector de Enfoque en Cuadrícula 2x3 */}
              <View style={styles.focusGrid}>
                {WORKOUT_TYPES.map((type) => {
                  const isSelected = selectedType === type.id;
                  return (
                    <TouchableOpacity
                      key={type.id}
                      style={[styles.focusCard, isSelected && styles.focusCardSelected]}
                      onPress={() => {
                        setSelectedType(type.id);
                        setWorkout(null);
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={type.icon as any}
                        size={22}
                        color={isSelected ? Colors.brand.primary : Colors.text.muted}
                      />
                      <Text style={[styles.focusLabel, isSelected && styles.focusLabelSelected]}>
                        {type.label}
                      </Text>
                      <Text style={styles.focusDuration}>{type.duration} min • {type.focus}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Botón de Invocación Directa con CORTEX */}
              {!workout && (
                <TouchableOpacity
                  style={styles.invokeBtn}
                  onPress={generateWorkout}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? (
                    <View style={styles.loadingRow}>
                      <ActivityIndicator color={Colors.text.inverse} size="small" />
                      <Text style={styles.invokeBtnText}>CORTEX forjando mazmorra instantánea...</Text>
                    </View>
                  ) : (
                    <View style={styles.loadingRow}>
                      <Ionicons name="sparkles" size={18} color={Colors.text.inverse} />
                      <Text style={styles.invokeBtnText}>Generar & Entrenar Ya</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Rutina Generada Simplificada */}
            {workout && (
              <View style={styles.generatedWorkoutBox}>
                <View style={styles.workoutHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.workoutMainTitle}>{workout.title}</Text>
                    <Text style={styles.workoutRewardText}>
                      Recompensa del Sistema: +{workout.totalXP || 150} XP
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.reRollBtn}
                    onPress={() => setWorkout(null)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="refresh" size={16} color={Colors.brand.primary} />
                  </TouchableOpacity>
                </View>

                {/* Ejercicios Principales en Formato Circuito */}
                {workout.main?.length > 0 && (
                  <View style={styles.exerciseSection}>
                    <Text style={styles.phaseHeader}>Estaciones del Circuito</Text>
                    {workout.main.map((ex: any, i: number) => {
                      const exGuide = resolveExerciseGuide(ex.exercise || '');

                      return (
                        <View key={i} style={styles.exerciseCard}>
                          <View style={styles.exIndexCircle}>
                            <Text style={styles.exIndexText}>{i + 1}</Text>
                          </View>
                          <ExerciseMedia
                            gifUrl={exGuide.cdnGifUrl}
                            rawGifUrl={exGuide.rawGifUrl}
                            thumbnailUrl={exGuide.thumbnailUrl}
                            style={styles.exThumbMini}
                            resizeMode="cover"
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.exName}>{ex.exercise || exGuide.name}</Text>
                            <Text style={styles.exDetails}>
                              {ex.sets || 3} series × {ex.reps || '12 reps'} | Descanso: 20s
                            </Text>
                          </View>
                          <View style={styles.questRewardPill}>
                            <Text style={styles.questRewardPillText}>+{ex.xp || 30} XP</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Directivas CORTEX */}
                {workout.tips?.length > 0 && (
                  <View style={styles.cortexTipCard}>
                    <Ionicons name="hardware-chip-outline" size={18} color={Colors.brand.primary} />
                    <Text style={styles.cortexTipText}>
                      {workout.tips[0]}
                    </Text>
                  </View>
                )}

                {/* Botón Iniciar Circuito de Mazmorra (Reconstruye desde workout actual) */}
                <TouchableOpacity
                  style={styles.startDungeonCircuitBtn}
                  onPress={handleLaunchExpressWorkout}
                  activeOpacity={0.85}
                >
                  <Ionicons name="play" size={18} color={Colors.text.inverse} />
                  <Text style={styles.startDungeonCircuitText}>
                    ENTRENAR CIRCUITO DE MAZMORRA
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}


      </ScrollView>

      {/* Modal de Alarma y Recordatorios */}
      <PlanAlarmModal
        visible={showAlarmModal}
        onClose={() => setShowAlarmModal(false)}
      />

      {/* Modal de Circuito de Entrenamiento (Planes CORTEX) */}
      <PlanCircuitModal
        visible={showCircuitModal}
        plan={activePlan || null}
        dayNumber={circuitDayNumber}
        autoStart={circuitAutoStart}
        skipInternalCircuitLog={true}
        onClose={() => setShowCircuitModal(false)}
        onCompleteDay={handleToggleDayComplete}
      />

      {/* Modal de Circuito de Mazmorra IA & Jefe */}
      <PlanCircuitModal
        visible={showDungeonModal}
        customCircuit={dungeonCircuit}
        autoStart={true}
        skipInternalCircuitLog={true}
        onClose={() => setShowDungeonModal(false)}
        onCompleteDay={handleCompleteDungeonCircuit}
      />

      {/* Modal de Recuperación Táctica On-Demand */}
      <RecoveryModal
        visible={showRecoveryModal}
        onClose={() => setShowRecoveryModal(false)}
      />

      {/* Modal de Configuración Clave CORTEX (BYOK) */}
      <CortexKeyModal
        visible={showKeyModal}
        onClose={() => setShowKeyModal(false)}
      />

      {/* Modal de Celebración de Plan Conquistado al 100% */}
      <PlanCompletedModal
        visible={showPlanCompletedModal}
        plan={completedModalPlan}
        recommendedNextPlan={getRecommendedNextPlan()}
        onClose={() => setShowPlanCompletedModal(false)}
        onSelectPlan={(newPlan) => handleSelectPlan(newPlan)}
        onRepeatPlan={async () => {
          await resetCurrentPlanProgress();
          Alert.alert('Ciclo Reiniciado 🔄', `Puedes volver a realizar los días de este plan.`);
        }}
      />

      {/* Modal de Advertencia Biomédica: Importancia del Descanso */}
      <RestAdvisoryModal
        visible={showRestAdvisoryModal}
        planTitle={pendingRestPlan?.title || activePlan?.title}
        planEmoji={pendingRestPlan?.emoji || activePlan?.emoji}
        dayNumber={pendingRestDayNumber}
        sessionTitle={
          pendingRestPlan?.daysSchedule?.find((d) => d.dayNumber === pendingRestDayNumber)?.title ||
          activePlan?.daysSchedule?.find((d) => d.dayNumber === pendingRestDayNumber)?.title ||
          'Circuito Táctico'
        }
        onStartTomorrow={handleStartTomorrow}
        onStartAnyway={handleStartAnyway}
        onClose={() => setShowRestAdvisoryModal(false)}
      />

      {/* Modal de Re-Calibración de Directiva CORTEX */}
      <Modal
        visible={showRecalibrateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRecalibrateModal(false)}
      >
        <View style={styles.recalibrateModalOverlay}>
          <View style={styles.recalibrateModalContent}>
            <View style={styles.recalibrateModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="hardware-chip" size={20} color={Colors.brand.primary} />
                <Text style={styles.recalibrateModalTitle}>Re-calibrar Directiva CORTEX</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowRecalibrateModal(false)}
                style={styles.recalibrateCloseBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#98A2B3" />
              </TouchableOpacity>
            </View>

            <Text style={styles.recalibrateModalDesc}>
              ¿Deseas enfocar un estímulo biomecánico específico hoy? CORTEX reconfigurará la directiva diaria según tu selección.
            </Text>

            <ScrollView style={styles.recalibrateList} showsVerticalScrollIndicator={false}>
              {RECALIBRATION_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.id}
                  style={styles.recalibrateOptionCard}
                  onPress={() => handleRecalibrate(opt.id)}
                  disabled={isRecalibrating}
                  activeOpacity={0.8}
                >
                  <Text style={styles.recalibrateOptionEmoji}>{opt.emoji}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.recalibrateOptionLabel}>{opt.label}</Text>
                    <Text style={styles.recalibrateOptionDesc}>{opt.desc}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.brand.primary} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* Modal del Ejército de Sombras */}
      <ShadowArmyModal
        visible={showShadowArmyModal}
        onClose={() => setShowShadowArmyModal(false)}
        uid={user?.uid || 'guest'}
      />

      {/* Modal de Asalto y Tarjeta de Victoria de Jefe de Mazmorra */}
      <RaidClearShareModal
        visible={showBossVictoryShareModal}
        onClose={() => setShowBossVictoryShareModal(false)}
        isBossRaid={true}
        bossName={lastDefeatedBossInfo?.name || currentBoss.name}
        bossTitle={lastDefeatedBossInfo?.title || currentBoss.title}
        rankBadge={lastDefeatedBossInfo?.rank || currentBoss.rankBadge || 'RANGO S'}
        bossImageUrl={lastDefeatedBossInfo?.imageUrl || currentBoss.imageUrl}
        hunterName={user?.name || 'Cazador del Sistema'}
        hunterLevel={user?.level || 1}
        xpEarned={lastDefeatedBossInfo?.xpReward || currentBoss.xpReward}
        totalTimeMinutes={30}
        streakDays={user?.streak || 1}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  shadowArmyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderViolet,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 4,
  },
  shadowArmyBannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadowArmyBannerTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontFamily: Fonts.bold,
  },
  shadowArmyBannerSub: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 15,
  },
  safe: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 4,
  },
  headerSystemBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  headerLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.brand.primary,
  },
  headerSystemTag: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  headerRankSubTag: {
    color: Colors.text.muted,
    fontSize: 10,
    fontFamily: Fonts.semibold,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontFamily: Fonts.bold,
  },
  headerSubtitle: {
    color: Colors.text.secondary,
    fontSize: 12.5,
  },
  topTabs: {
    flexDirection: 'row',
    backgroundColor: Colors.bg.deepCard,
    padding: 4,
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  topTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.full,
  },
  topTabBtnActive: {
    backgroundColor: Colors.brand.primary,
  },
  topTabBtnActiveBoss: {
    backgroundColor: '#DC2626',
  },
  topTabBtnActiveExpress: {
    backgroundColor: Colors.brand.primary,
  },
  topTabText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  topTabTextActive: {
    color: Colors.text.inverse,
    fontFamily: Fonts.bold,
  },
  topTabTextActiveBoss: {
    color: '#FFFFFF',
    fontFamily: Fonts.bold,
  },
  topTabTextActiveExpress: {
    color: Colors.text.inverse,
    fontFamily: Fonts.bold,
  },
  catalogExpandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderRadius: Radius.full,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  catalogExpandBtnText: {
    color: Colors.brand.primary,
    fontSize: 12.5,
    fontFamily: Fonts.bold,
  },
  bossShadowRewardBox: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderWidth: 1,
    borderColor: Colors.borderViolet,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  bossShadowRewardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bossShadowRewardTag: {
    color: '#C4B5FD',
    fontSize: 9.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  bossShadowRewardTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontFamily: Fonts.bold,
  },
  bossShadowRewardDesc: {
    color: Colors.brand.primary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
  },
  container: {
    paddingHorizontal: 16,
    paddingBottom: 36,
    gap: 16,
  },

  // Plan Conquistado (100% Completado)
  conqueredPlanCard: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.brand.primary,
    gap: 12,
  },
  conqueredHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  conqueredTrophyBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    borderWidth: 1,
    borderColor: Colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conqueredPill: {
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  conqueredPillText: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontFamily: Fonts.bold,
  },
  conqueredDaysCount: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  conqueredDesc: {
    color: Colors.text.secondary,
    fontSize: 12.5,
    lineHeight: 18,
  },
  cortexNextPlanBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    padding: 12,
    gap: 6,
  },
  cortexNextPlanLabel: {
    color: '#10B981',
    fontSize: 10,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
  },
  cortexNextPlanTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontFamily: Fonts.bold,
  },
  selectNewPlanBtn: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radius.full,
    marginTop: 4,
  },
  selectNewPlanBtnText: {
    color: Colors.text.inverse,
    fontSize: 12.5,
    fontFamily: Fonts.bold,
  },
  conqueredActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  browseCatalogBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  browseCatalogBtnText: {
    color: Colors.brand.primary,
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },
  repeatCycleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.full,
  },
  repeatCycleBtnText: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
  },

  // Plan Activo
  activePlanCard: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1.2,
    borderColor: Colors.borderAccent,
    gap: 12,
  },
  activePlanTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  activePlanBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  planTitleIconBox: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  activeStatusText: {
    color: '#10B981',
    fontSize: 9.5,
    fontFamily: Fonts.bold,
  },
  questProgressBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  questProgressText: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontFamily: Fonts.bold,
  },
  activePlanTitle: {
    color: '#FFFFFF',
    fontSize: 17.5,
    fontFamily: Fonts.bold,
  },
  activePlanTapHint: {
    color: Colors.brand.primary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
    marginTop: 3,
  },
  alarmPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  alarmPillText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  segmentedProgressBar: {
    flexDirection: 'row',
    gap: 4,
    height: 5,
    marginVertical: 2,
  },
  progressSegment: {
    flex: 1,
    height: '100%',
    backgroundColor: Colors.bg.elevated,
    borderRadius: 2.5,
  },
  progressSegmentDone: {
    backgroundColor: Colors.brand.primary,
  },
  nextDayBox: {
    backgroundColor: Colors.bg.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  hunterTelemetryPillCyan: {
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  hunterTelemetryTextCyan: {
    color: Colors.brand.primary,
    fontSize: 9.5,
    fontFamily: Fonts.bold,
  },
  hunterTelemetryPillPurple: {
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hunterTelemetryTextPurple: {
    color: '#F2F2F2',
    fontSize: 9.5,
    fontFamily: Fonts.semibold,
  },
  hunterTelemetryPillGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  hunterTelemetryTextGreen: {
    color: '#10B981',
    fontSize: 9.5,
    fontFamily: Fonts.bold,
  },
  nextDayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nextDayHeader: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  stationsBadge: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontFamily: Fonts.bold,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  nextDayTitle: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontFamily: Fonts.bold,
    marginTop: 2,
  },
  nextDayFocus: {
    color: Colors.text.secondary,
    fontSize: 12,
    marginTop: 1,
  },
  nextDayActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  startCircuitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: 11,
  },
  startCircuitBtnText: {
    color: Colors.text.inverse,
    fontSize: 12.5,
    fontFamily: Fonts.bold,
  },
  completeDayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  completeDayBtnDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10B981',
  },
  completeDayBtnText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  completeDayBtnTextDone: {
    color: '#10B981',
  },
  toggleDaysBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  toggleDaysText: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
  },
  allDaysList: {
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    paddingTop: 10,
  },
  miniDayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.bg.card,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  miniDayCardDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  miniCheckButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: Colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniCheckButtonDone: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  miniCheckInnerRing: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0, 229, 255, 0.5)',
  },
  miniDayIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniDayIconText: {
    color: Colors.text.secondary,
    fontSize: 10.5,
    fontFamily: Fonts.bold,
  },
  miniDayName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: Fonts.bold,
  },
  miniDayNameDone: {
    textDecorationLine: 'line-through',
    color: Colors.text.muted,
  },
  miniDaySub: {
    color: Colors.text.secondary,
    fontSize: 11,
    marginTop: 1,
  },
  questRewardPill: {
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  questRewardPillDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  questRewardPillText: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontFamily: Fonts.bold,
  },
  questRewardPillTextDone: {
    color: '#10B981',
  },
  noPlanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noPlanIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPlanTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  noPlanDesc: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 16,
  },

  // Filtros
  categoryPillsScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 3,
  },
  catPill: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catPillActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  catPillText: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
  },
  catPillTextActive: {
    color: Colors.text.inverse,
    fontFamily: Fonts.bold,
  },

  // Catálogo de Planes
  plansList: {
    gap: 12,
  },
  planCardItem: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  planCardItemActive: {
    borderColor: Colors.brand.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.05)',
  },
  planCardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  planItemEmojiBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planEmoji: {
    fontSize: 20,
  },
  planTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
  planSub: {
    color: Colors.text.secondary,
    fontSize: 11.5,
  },
  attrBadge: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  attrBadgeText: {
    fontSize: 9.5,
    fontFamily: Fonts.bold,
  },
  planDesc: {
    color: Colors.text.secondary,
    fontSize: 12,
    lineHeight: 17,
  },
  planFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  metaBadgeText: {
    color: Colors.text.secondary,
    fontSize: 10,
    fontFamily: Fonts.semibold,
  },
  selectBtn: {
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginLeft: 'auto',
  },
  selectBtnActive: {
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.brand.primary,
  },
  selectBtnText: {
    color: Colors.text.inverse,
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },
  selectBtnTextActive: {
    color: Colors.brand.primary,
  },

  // Mazmorra IA & Asalto Semanal
  dungeonContainer: {
    gap: 16,
  },
  dungeonIntroCard: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  dungeonTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dungeonTitleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  questsTitleIconBox: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dungeonManaBadgeUnlimited: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.5)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  dungeonManaBadgeUnlimitedText: {
    color: '#F59E0B',
    fontSize: 9.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  dungeonManaBadgeStandard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  dungeonManaBadgeStandardText: {
    color: Colors.brand.primary,
    fontSize: 9.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  dungeonTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: Fonts.bold,
  },
  dungeonSubtitle: {
    color: Colors.text.secondary,
    fontSize: 12,
  },
  focusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  focusCard: {
    width: '48%',
    backgroundColor: Colors.bg.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: 4,
  },
  focusCardSelected: {
    borderColor: Colors.brand.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
  },
  focusLabel: {
    color: Colors.text.light,
    fontSize: 12.5,
    fontFamily: Fonts.bold,
  },
  focusLabelSelected: {
    color: Colors.brand.primary,
  },
  focusDuration: {
    color: Colors.text.muted,
    fontSize: 10.5,
  },
  invokeBtn: {
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  invokeBtnText: {
    color: Colors.text.inverse,
    fontSize: 13.5,
    fontFamily: Fonts.bold,
  },
  generatedWorkoutBox: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    gap: 12,
  },
  workoutHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  workoutMainTitle: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontFamily: Fonts.bold,
  },
  workoutRewardText: {
    color: Colors.brand.primary,
    fontSize: 11.5,
    fontFamily: Fonts.bold,
    marginTop: 2,
  },
  reRollBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  exerciseSection: {
    gap: 8,
  },
  phaseHeader: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.bg.card,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  exIndexCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 229, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exIndexText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  exThumbMini: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  exName: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontFamily: Fonts.bold,
  },
  exDetails: {
    color: Colors.text.secondary,
    fontSize: 10.5,
    marginTop: 2,
  },
  cortexTipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.card,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  cortexTipText: {
    flex: 1,
    color: Colors.text.light,
    fontSize: 11.5,
    lineHeight: 16,
  },
  startDungeonCircuitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: 14,
  },
  startDungeonCircuitText: {
    color: Colors.text.inverse,
    fontSize: 13,
    fontFamily: Fonts.bold,
  },

  // Boss Raid / Puerta Roja
  bossTeaserBanner: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderRadius: Radius.xl,
    padding: 14,
    marginBottom: 4,
  },
  bossTeaserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bossTeaserIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  bossTeaserEmoji: {
    fontSize: 22,
  },
  bossTeaserTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  bossTeaserTag: {
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
  },
  bossXpMiniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  bossXpMiniText: {
    fontSize: 11,
    fontFamily: Fonts.bold,
    color: '#F59E0B',
  },
  bossTeaserName: {
    fontSize: 14,
    fontFamily: Fonts.bold,
    color: '#F8FAFC',
  },
  bossTeaserSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },

  bossCard: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1.5,
    borderRadius: Radius.xl,
    padding: 18,
    gap: 12,
  },
  bossBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bossTag: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: Radius.full,
  },
  bossTagText: {
    fontSize: 10,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  bossRewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  bossRewardText: {
    color: Colors.brand.gold,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  bossHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bossAvatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  bossEmoji: {
    fontSize: 26,
  },
  bossName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: Fonts.bold,
  },
  bossTitle: {
    color: Colors.text.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  bossHpContainer: {
    gap: 4,
  },
  bossHpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bossHpLabel: {
    color: Colors.text.secondary,
    fontSize: 9.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.8,
  },
  bossHpValue: {
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  bossHpTrack: {
    height: 7,
    backgroundColor: Colors.bg.elevated,
    borderRadius: 3.5,
    overflow: 'hidden',
  },
  bossHpFill: {
    height: '100%',
    borderRadius: 3.5,
  },
  bossLoreBox: {
    backgroundColor: Colors.bg.card,
    borderRadius: 14,
    padding: 12,
    borderLeftWidth: 2,
    borderLeftColor: Colors.brand.secondary,
    gap: 2,
  },
  bossLore: {
    color: Colors.text.light,
    fontSize: 11.5,
    lineHeight: 17,
    fontStyle: 'italic',
  },
  bossStationsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bossStationsText: {
    color: Colors.text.secondary,
    fontSize: 11,
  },
  bossBattleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.full,
  },
  bossBattleBtnText: {
    color: Colors.text.inverse,
    fontSize: 13,
    fontFamily: Fonts.bold,
    letterSpacing: 0.4,
  },
  bossCountdownBox: {
    backgroundColor: Colors.bg.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  bossCountdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  bossCountdownLabel: {
    color: Colors.text.secondary,
    fontSize: 10,
    fontFamily: Fonts.bold,
    letterSpacing: 0.8,
  },
  bossCountdownClock: {
    fontSize: 22,
    fontFamily: Fonts.extrabold,
    letterSpacing: 1.2,
    marginVertical: 2,
  },
  bossCountdownSub: {
    color: Colors.text.muted,
    fontSize: 10.5,
    marginTop: 1,
  },
  newWeekOpportunityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.bg.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  newWeekOpportunityText: {
    flex: 1,
    color: Colors.text.light,
    fontSize: 11.5,
    lineHeight: 16,
  },
  bossDefeatedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  bossDefeatedBannerText: {
    flex: 1,
    color: '#10B981',
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
    lineHeight: 16,
  },

  // Selector de Entorno de Combate de Asalto (Casa vs Gym)
  bossLocationContainer: {
    backgroundColor: Colors.bg.card,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  bossLocationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bossLocationHeaderTitle: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
  },
  bossLocationSwitcherRow: {
    flexDirection: 'row',
    gap: 8,
  },
  bossLocationTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  bossLocationTabActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderColor: Colors.brand.primary,
  },
  bossLocationTabEmoji: {
    fontSize: 16,
  },
  bossLocationTabText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  bossLocationTabTextActive: {
    color: '#FFFFFF',
  },
  bossLocationTabSub: {
    color: Colors.text.muted,
    fontSize: 8.5,
    marginTop: 1,
  },
  bossDefeatedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: Radius.full,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  bossDefeatedButtonText: {
    color: '#10B981',
    fontSize: 12.5,
    fontFamily: Fonts.bold,
  },
  bossLockedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.full,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bossLockedBtnText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  sectionDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.semibold,
  },
  recoveryCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: Radius.xl,
    padding: 14,
  },
  recoveryCardIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recoveryCardTitle: {
    color: '#10B981',
    fontSize: 13.5,
    fontFamily: Fonts.bold,
  },
  recoveryCardSub: {
    color: Colors.text.secondary,
    fontSize: 11,
    marginTop: 2,
  },

  smartwatchWorkoutBanner: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 14,
    borderWidth: 1,
    gap: 6,
  },
  smartwatchWorkoutBannerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  smartwatchWorkoutBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  smartwatchWorkoutBadgeText: {
    fontSize: 9.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
  },
  smartwatchWorkoutMetricsTag: {
    color: Colors.text.secondary,
    fontSize: 10,
    fontFamily: Fonts.semibold,
  },
  smartwatchWorkoutTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
  smartwatchWorkoutDiagnosis: {
    color: Colors.text.light,
    fontSize: 11.5,
    lineHeight: 16,
  },
  smartwatchWorkoutLaunchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.full,
    marginTop: 4,
  },
  smartwatchWorkoutLaunchBtnText: {
    color: Colors.text.inverse,
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },

  // ================= CORTEX HERO BANNER & PRESCRIPCIÓN =================
  cortexHeroBanner: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.brand.primary,
    gap: 12,
  },
  cortexHeroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cortexSystemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cortexSystemTag: {
    color: Colors.brand.primary,
    fontSize: 10.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
  },
  cortexRecalibratePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  cortexRecalibratePillText: {
    color: Colors.brand.primary,
    fontSize: 10.5,
    fontFamily: Fonts.bold,
  },
  cortexHeroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cortexPlanEmojiBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cortexHeroTitle: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontFamily: Fonts.bold,
  },
  cortexHeroSubtitle: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    marginTop: 2,
  },
  cortexSpeechBox: {
    backgroundColor: Colors.bg.card,
    borderRadius: 14,
    padding: 11,
    borderLeftWidth: 3,
    borderLeftColor: Colors.brand.primary,
    gap: 4,
  },
  cortexSpeechHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cortexSpeechSender: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  cortexOverriddenBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  cortexOverriddenText: {
    color: '#C4B5FD',
    fontSize: 8.5,
    fontFamily: Fonts.bold,
  },
  cortexSpeechText: {
    color: Colors.text.light,
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  cortexPrescriptionChain: {
    flexDirection: 'row',
    backgroundColor: Colors.bg.card,
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
  },
  prescriptionStep: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  prescriptionStepLabel: {
    color: Colors.text.muted,
    fontSize: 8.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  prescriptionStepVal: {
    color: Colors.brand.primary,
    fontSize: 10.5,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  prescriptionDivider: {
    width: 1,
    height: 18,
    backgroundColor: Colors.border,
  },
  cortexLaunchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.brand.primary,
    paddingVertical: 13,
    borderRadius: Radius.full,
  },
  cortexLaunchBtnText: {
    color: Colors.text.inverse,
    fontSize: 12.5,
    fontFamily: Fonts.bold,
  },

  // Cabecera Catálogo de Protocolos
  catalogSectionHeader: {
    marginTop: 6,
    gap: 3,
  },
  catalogTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  catalogTitleText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
  catalogCountBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  catalogCountBadgeText: {
    color: Colors.brand.primary,
    fontSize: 9.5,
    fontFamily: Fonts.bold,
  },
  catalogSubtitleText: {
    color: Colors.text.secondary,
    fontSize: 11.5,
  },

  // Modal de Re-Calibración
  recalibrateModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  recalibrateModalContent: {
    backgroundColor: Colors.bg.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderTopColor: Colors.brand.primary,
    maxHeight: '80%',
    padding: 18,
    gap: 12,
  },
  recalibrateModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recalibrateModalTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
  recalibrateCloseBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recalibrateModalDesc: {
    color: Colors.text.secondary,
    fontSize: 12,
    lineHeight: 17,
  },
  recalibrateList: {
    maxHeight: 400,
  },
  recalibrateOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  recalibrateOptionEmoji: {
    fontSize: 22,
  },
  recalibrateOptionLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: Fonts.bold,
  },
  recalibrateOptionDesc: {
    color: Colors.text.muted,
    fontSize: 11,
  },
});
