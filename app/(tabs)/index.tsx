import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Animated,
  AppState,
} from 'react-native';
import { SafeScreen } from '../../components/ui/SafeScreen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserStore, getUserBMI } from '../../stores/userStore';
import { usePlanStore } from '../../stores/planStore';
import { useShadowArmyStore } from '../../stores/shadowArmyStore';
import { useToastStore } from '../../stores/toastStore';
import { getLocalDateKey } from '../../services/dateUtils';
import { StreakEngine, type DailyStreakStatus } from '../../services/streakEngine';
import { StreakStatusCard } from '../../components/gamification/StreakStatusCard';
import { RankBadge } from '../../components/ui/RankBadge';
import { type Quest } from '../../components/gamification/QuestCard';
import { QuestDetailModal } from '../../components/gamification/QuestDetailModal';
import {
  EXERCISE_GUIDES,
  resolveExerciseGuide,
  isExerciseAvailable,
  getCompatibleAlternativeKey,
  adaptCircuitForUser,
  HIGH_IMPACT_KNEE_IDS,
  KNEE_SAFE_REPLACEMENTS,
} from '../../constants/exercises';
import { DailyCompletionModal } from '../../components/gamification/DailyCompletionModal';
import { WeeklyWeightModal } from '../../components/progress/WeeklyWeightModal';
import { useProgressStore } from '../../stores/progressStore';
import { getXPForNextLevel, getRankByXP } from '../../constants/ranks';
import { generateDailyQuests, generateDailyTip } from '../../services/gemini';
import { generateProceduralDailyQuests } from '../../services/exerciseRoutineEngine';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import type { UserContext } from '../../services/gemini';
import { renderAvatarContent } from '../../components/ui/Avatar';
import { useWaterStore } from '../../stores/waterStore';
import { useAchievementStore } from '../../stores/achievementStore';
import { useTitleStore } from '../../stores/titleStore';
import { usePenaltyStore } from '../../stores/penaltyStore';
import { Haptics } from '../../services/haptics';
import { SoundEffects } from '../../services/soundEffects';
import { CORTEXNotifications } from '../../services/notifications';
import { SmartwatchSyncModal } from '../../components/smartwatch/SmartwatchSyncModal';
import { useSmartwatchStore } from '../../stores/smartwatchStore';
import { PlanCircuitModal, type CustomCircuitData } from '../../components/plans/PlanCircuitModal';
import { TodayWorkoutCard } from '../../components/dashboard/TodayWorkoutCard';
import { DailyRewardChestModal } from '../../components/gamification/DailyRewardChestModal';

const getTodayDateKey = (): string => getLocalDateKey();

// Protocolo táctico base con exactamente 5 Misiones Diarias
export const DEFAULT_FIVE_QUESTS: Quest[] = [
  {
    id: 'quest_1',
    exerciseKey: 'pushups',
    title: 'Misión 1: Flexiones Militares Tácticas',
    description: 'Ejecuta 3 series con cadencia lenta de 4s bajada y 2s pausa isométrica.',
    category: 'exercise',
    xpReward: 120,
    statBoost: { stat: 'strength', value: 1 },
    icon: '⚔️',
    completed: false,
    exerciseName: 'Flexiones Militares / Push-Ups',
    targetMuscles: ['Pectorales', 'Tríceps', 'Deltoides', 'Core'],
    sets: 3,
    reps: '10 - 12 reps lentas',
    difficulty: 'Rango E',
    instructions: [
      'Manos al ancho de hombros con el cuerpo en línea recta.',
      'Desciende despacio en 4 segundos hasta 2 cm del suelo.',
      'Sostén 2 segundos de pausa isométrica en el fondo.',
      'Empuja constante en 2 segundos hasta la posición inicial.',
    ],
    cortexAdvice: 'El control excéntrico es la clave del poder físico.',
  },
  {
    id: 'quest_2',
    exerciseKey: 'squats',
    title: 'Misión 2: Sentadillas Tácticas de Cazador',
    description: 'Desarrolla la base del tren inferior con descenso controlado y máxima estabilidad articular.',
    category: 'exercise',
    xpReward: 120,
    statBoost: { stat: 'agility', value: 1 },
    icon: '🦵',
    completed: false,
    exerciseName: 'Sentadillas Tácticas / Potty Squat',
    targetMuscles: ['Cuádriceps', 'Glúteos', 'Isquiotibiales', 'Cadena Posterior'],
    sets: 3,
    reps: '10 - 12 reps lentas',
    difficulty: 'Rango E',
    instructions: [
      'Pies separados al ancho de hombros con puntas ligeramente hacia afuera.',
      'Baja despacio en 3 segundos empujando la cadera hacia atrás hasta los 90°.',
      'Pausa isométrica de 1 segundo en el paralelo sin rebotar.',
      'Sube con potencia constante empujando exclusivamente desde los talones.',
    ],
    cortexAdvice: 'Rodillas alineadas con el segundo dedo del pie. Si tienes sobrepeso, siéntate en una silla (Box Squat) para proteger tus meniscos.',
  },
  {
    id: 'quest_3',
    exerciseKey: 'pike',
    title: 'Misión 3: Flexiones en Pica / Pike Push-Ups',
    description: 'Enfoque estricto en deltoides, hombros y tríceps con peso corporal.',
    category: 'exercise',
    xpReward: 120,
    statBoost: { stat: 'strength', value: 1 },
    icon: '⚡',
    completed: false,
    exerciseName: 'Flexiones en Pica / Pike Push-Ups',
    targetMuscles: ['Deltoides anterior', 'Deltoides medio', 'Tríceps', 'Core'],
    sets: 3,
    reps: '8 - 10 reps lentas',
    difficulty: 'Rango D',
    instructions: [
      'Posición de V invertida con cadera elevada y piernas rectas.',
      'Baja la cabeza despacio en 4 segundos hacia el frente de tus manos.',
      'Sostén 2 segundos de tensión pura en hombros en el fondo.',
      'Empuja con potencia en 2 segundos hasta extender los brazos.',
    ],
    cortexAdvice: 'Excelente para construir fuerza de empuje vertical sin mancuernas ni pesas.',
  },
  {
    id: 'quest_4',
    exerciseKey: 'diamond',
    title: 'Misión 4: Flexiones Diamante de Poder',
    description: 'Alinea los dedos para enfocar el esfuerzo en tríceps y pectoral interno.',
    category: 'exercise',
    xpReward: 130,
    statBoost: { stat: 'strength', value: 2 },
    icon: '💎',
    completed: false,
    exerciseName: 'Flexiones Diamante / Diamond Push-Ups',
    targetMuscles: ['Tríceps', 'Pectoral Interno', 'Deltoides anterior'],
    sets: 3,
    reps: '8 - 10 reps lentas',
    difficulty: 'Rango D',
    instructions: [
      'Junta las manos formando un diamante bajo el centro del pecho.',
      'Desciende despacio en 4 segundos sintiendo la tensión en tríceps.',
      'Pausa de 2 segundos rozando el dorso de las manos.',
      'Empuja con potencia controlada en 2 segundos.',
    ],
    cortexAdvice: 'Si la intensidad es muy alta, apoya las rodillas para no comprometer la técnica.',
  },
  {
    id: 'quest_5',
    exerciseKey: 'rear_lunge',
    title: 'Misión 5: Zancadas Tácticas de Agilidad',
    description: 'Paso largo y controlado para fuerza unilateral y estabilidad de rodilla.',
    category: 'exercise',
    xpReward: 130,
    statBoost: { stat: 'agility', value: 2 },
    icon: '⚡',
    completed: false,
    exerciseName: 'Zancadas Tácticas / Reverse Lunge',
    targetMuscles: ['Cuádriceps', 'Glúteos', 'Isquiotibiales', 'Equilibrio'],
    sets: 3,
    reps: '10 reps por pierna',
    difficulty: 'Rango D',
    instructions: [
      'Da un paso hacia atrás (zancada inversa) manteniendo el torso erguido.',
      'Desciende en 3 segundos hasta que la rodilla trasera quede a 2 cm del suelo.',
      'Sostén 1 segundo de pausa manteniendo la tibia delantera a 90°.',
      'Impulsa desde el talón delantero para volver a la posición inicial.',
    ],
    cortexAdvice: 'El paso hacia atrás (zancada inversa) elimina más del 50% del estrés de cizallamiento en la rótula.',
  },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, addXP, updateProfile, isLoading } = useUserStore();
  const { isCurrentPlanCompleted, getActivePlan, completedDayNumbers, completePlanDay } = usePlanStore();
  const router = useRouter();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const questsSectionYRef = useRef(0);
  const lastLoadedDateRef = useRef<string>(getTodayDateKey());
  const lastLoadedEquipmentRef = useRef<string>('');
  const togglingQuestIdsRef = useRef<Set<string>>(new Set());
  const [quests, setQuests] = useState<Quest[]>([]);
  const [selectedQuest, setSelectedQuest] = useState<Quest | null>(null);
  const [loadingQuests, setLoadingQuests] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [bonusClaimed, setBonusClaimed] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [showWeeklyWeightModal, setShowWeeklyWeightModal] = useState(false);
  const [showSmartwatchModal, setShowSmartwatchModal] = useState(false);
  const [showAdaptedCircuitModal, setShowAdaptedCircuitModal] = useState(false);
  const [smartwatchCircuitData, setSmartwatchCircuitData] = useState<CustomCircuitData | null>(null);
  const [streakStatus, setStreakStatus] = useState<DailyStreakStatus | null>(null);
  const [showDailyChestModal, setShowDailyChestModal] = useState(false);
  const [isDailyChestClaimedToday, setIsDailyChestClaimedToday] = useState(false);
  const [showTodayPlanModal, setShowTodayPlanModal] = useState(false);
  const [todayCircuitAutoStart, setTodayCircuitAutoStart] = useState(false);
  const [activeQuestCircuit, setActiveQuestCircuit] = useState<{ questId: string; data: CustomCircuitData } | null>(null);
  const [cortexTip, setCortexTip] = useState<string>(
    'Controla la cadencia excéntrica en cada repetición para mejorar fuerza y control articular'
  );

  // Burbuja Flotante Táctica CORTEX (Esquina Superior Derecha)
  const [showCortexBubble, setShowCortexBubble] = useState(false);
  const bubbleAnim = useRef(new Animated.Value(0)).current;
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissCortexBubble = useCallback(() => {
    if (bubbleTimerRef.current) {
      clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
    Animated.timing(bubbleAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowCortexBubble(false);
    });
  }, [bubbleAnim]);

  const triggerCortexBubble = useCallback(
    (durationMs = 7000) => {
      if (bubbleTimerRef.current) {
        clearTimeout(bubbleTimerRef.current);
      }
      setShowCortexBubble(true);
      Animated.spring(bubbleAnim, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }).start();

      bubbleTimerRef.current = setTimeout(() => {
        dismissCortexBubble();
      }, durationMs);
    },
    [bubbleAnim, dismissCortexBubble]
  );

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) {
        clearTimeout(bubbleTimerRef.current);
      }
    };
  }, []);

  const checkDailyChestStatus = useCallback(async () => {
    try {
      const todayKey = getTodayDateKey();
      const uid = user?.uid || 'guest';
      const claimed = await AsyncStorage.getItem(`@fitrise_daily_chest_${uid}_${todayKey}`);
      setIsDailyChestClaimedToday(claimed === 'claimed');
    } catch {
      // Ignorar error de lectura local
    }
  }, [user?.uid]);

  const refreshStreakStatus = useCallback(async () => {
    if (!user?.uid) return;
    const status = await StreakEngine.getDailyStatus(user.uid);
    setStreakStatus(status);
  }, [user?.uid]);

  useFocusEffect(
    useCallback(() => {
      const todayKey = getTodayDateKey();
      const currentEq = [...(user?.equipment && user.equipment.length > 0 ? user.equipment : ['none'])].sort().join(',');
      refreshStreakStatus();
      checkDailyChestStatus();
      if (user?.uid) {
        loadTodayWater(user.uid);
        usePlanStore.getState().syncCortexDailyDirective(user);
        if (lastLoadedDateRef.current !== todayKey || lastLoadedEquipmentRef.current !== currentEq) {
          lastLoadedDateRef.current = todayKey;
          lastLoadedEquipmentRef.current = currentEq;
          loadQuests();
        }
      }
    }, [refreshStreakStatus, checkDailyChestStatus, user])
  );

  // Refrescar al volver desde background tras medianoche
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && user?.uid) {
        const todayKey = getTodayDateKey();
        checkDailyChestStatus();
        loadTodayWater(user.uid);
        refreshStreakStatus();
        if (lastLoadedDateRef.current !== todayKey) {
          lastLoadedDateRef.current = todayKey;
          loadQuests();
        }
      }
    });
    return () => sub.remove();
  }, [user?.uid, checkDailyChestStatus, refreshStreakStatus]);

  // Indicador de estado del Sistema (sin bucles decorativos)

  const {
    initialize: initSmartwatch,
    adaptiveWorkout,
    brand: watchBrand,
    deviceName: watchDeviceName,
    isConnected: isWatchConnected,
    metrics: watchMetrics,
  } = useSmartwatchStore();
  const { loadProgress, recordDailyQuestsCompleted } = useProgressStore();
  const { loadTodayWater, currentMl, targetMl, cupsDrank, drinkCup, drinkCups, undoCup } = useWaterStore();
  const { loadAchievements, checkAutomaticAchievements } = useAchievementStore();
  const { currentTitle, loadAndEvaluateTitle } = useTitleStore();
  const { isPenaltyActive, checkAndTriggerPenalty, resolvePenalty } = usePenaltyStore();

  useEffect(() => {
    if (!isLoading) {
      if (!user || !user.goals || user.goals.length === 0) {
        router.replace('/(auth)/onboarding');
      }
    }
  }, [user, isLoading]);

  useEffect(() => {
    initSmartwatch();
    if (!user?.uid) return;
    let isCancelled = false;

    (async () => {
      const uid = user.uid;
      await Promise.all([
        useShadowArmyStore.getState().initialize(uid),
        usePlanStore.getState().initialize(),
        loadTodayWater(uid),
        loadAchievements(uid),
        loadProgress(uid),
      ]);
      if (isCancelled) return;

      await CORTEXNotifications.scheduleDailyDirectives();
      await StreakEngine.validateStreakOnAppLaunch(uid);
      if (isCancelled) return;

      await Promise.all([refreshStreakStatus(), loadQuests()]);
      if (isCancelled) return;

      const freshUser = useUserStore.getState().user;
      if (!freshUser) return;

      const weeklyCircuits = useProgressStore.getState().getWeeklyCircuitsCount();
      const weeklyQuestDays = useProgressStore.getState().getWeeklyQuestDaysCount();
      const bossDefeated = useAchievementStore.getState().unlockedIds.includes('boss_weekly_slayer');

      await loadAndEvaluateTitle(uid, {
        weeklyCircuits,
        weeklyQuestDays,
        bossDefeated,
        waterFullToday: useWaterStore.getState().isWaterFullToday(),
      });

      if (useProgressStore.getState().isWeeklyCheckinDue()) {
        setShowWeeklyWeightModal(true);
      }

      await checkAutomaticAchievements(uid, freshUser, {
        weeklyCircuits,
        completedQuestDaysCount: useProgressStore.getState().completedQuestDays.length,
        waterCupsToday: useWaterStore.getState().cupsDrank,
        weightLogsCount: useProgressStore.getState().weightLogs.length,
        bossDefeated,
      });
    })();

    return () => {
      isCancelled = true;
    };
  }, [user?.uid]);

  const rank = user ? getRankByXP(user.totalXP) : null;
  const xpInfo = user ? getXPForNextLevel(user.totalXP) : null;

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
        kneeFriendly: user.kneeFriendly,
        bmi: getUserBMI(user.weight, user.height),
        activeTitle: currentTitle?.name,
        penaltyActive: isPenaltyActive,
        waterIntakeMl: currentMl,
        waterTargetMl: targetMl,
        smartwatch: isWatchConnected && watchBrand ? {
          brand: watchBrand,
          deviceName: watchDeviceName || watchBrand,
          steps: watchMetrics.steps,
          stepGoal: watchMetrics.stepGoal,
          heartRate: watchMetrics.currentHeartRate,
          restingHeartRate: watchMetrics.restingHeartRate,
          activeCalories: watchMetrics.activeCalories,
          sleepHours: watchMetrics.sleepHours,
          readinessScore: watchMetrics.readinessScore,
          stressLevel: watchMetrics.stressLevel,
        } : undefined,
      }
    : null;

  useEffect(() => {
    if (user?.uid && userContext) {
      const today = getTodayDateKey();
      const tipKey = `@fitrise_daily_tip_${user.uid}_${today}`;
      AsyncStorage.getItem(tipKey).then((saved) => {
        if (saved) {
          setCortexTip(saved);
        } else {
          generateDailyTip(userContext)
            .then((tip) => {
              if (tip && tip.trim()) {
                const cleaned = tip.replace(/\n+/g, ' ').trim();
                setCortexTip(cleaned);
                AsyncStorage.setItem(tipKey, cleaned).catch(() => {});
              }
            })
            .catch(() => {});
        }
      });
    }
  }, [user?.uid]);

  const enrichQuest = (q: any, index: number): Quest => {
    const text = `${q.title || ''} ${q.description || ''} ${q.exerciseName || ''}`.toLowerCase();
    const userEq = userContext?.equipment || ['none'];
    let guide = EXERCISE_GUIDES.default;

    // 1. Si la quest trae una clave directa o ID de ejercicio, resolverla prioritariamente
    if (q.exerciseId || q.imageKey || q.exerciseKey) {
      guide = resolveExerciseGuide(q.exerciseId || q.imageKey || q.exerciseKey);
    } else if (
      text.includes('estira') ||
      text.includes('stretch') ||
      text.includes('descompre') ||
      text.includes('recupera') ||
      text.includes('movilidad') ||
      text.includes('mariposa') ||
      text.includes('yoga')
    ) {
      // Prioridad alta a protocolos de recuperación/estiramiento: previene que "pecho" active flexiones
      if (text.includes('pecho') || text.includes('hombro') || text.includes('pectoral')) {
        guide = resolveExerciseGuide('1167');
      } else if (text.includes('espalda') || text.includes('dorsal') || text.includes('columna')) {
        guide = resolveExerciseGuide('1346');
      } else if (text.includes('isquio') || text.includes('hamstring') || text.includes('pierna')) {
        guide = resolveExerciseGuide('1585');
      } else if (text.includes('glute') || text.includes('cadera') || text.includes('piriforme')) {
        guide = resolveExerciseGuide('1424');
      } else if (text.includes('cuad') || text.includes('quad')) {
        guide = resolveExerciseGuide('1512');
      } else if (text.includes('cuello') || text.includes('cervic')) {
        guide = resolveExerciseGuide('1403');
      } else {
        guide = resolveExerciseGuide('1494');
      }
    } else if (text.includes('diamante') || text.includes('diamond')) {
      guide = (EXERCISE_GUIDES as any).diamond || EXERCISE_GUIDES.pushups;
    } else if (text.includes('zancada') || text.includes('lunge')) {
      guide = (EXERCISE_GUIDES as any).lunges || EXERCISE_GUIDES.squats;
    } else if (text.includes('plancha') || text.includes('plank')) {
      guide = (EXERCISE_GUIDES as any).plank || EXERCISE_GUIDES.pushups;
    } else if (text.includes('dominada') || text.includes('pullup') || text.includes('pull-up')) {
      guide = isExerciseAvailable('pullups', userEq)
        ? (EXERCISE_GUIDES as any).pullups
        : (EXERCISE_GUIDES as any).pike;
    } else if (text.includes('fondo') || text.includes('dip')) {
      guide = isExerciseAvailable('dips', userEq)
        ? (EXERCISE_GUIDES as any).dips
        : (EXERCISE_GUIDES as any).diamond;
    } else if (text.includes('sentadilla') || text.includes('squat') || text.includes('pierna')) {
      guide = EXERCISE_GUIDES.squats;
    } else if (text.includes('biceps') || text.includes('curl') || text.includes('brazo')) {
      guide = isExerciseAvailable('curls', userEq)
        ? EXERCISE_GUIDES.curls
        : (EXERCISE_GUIDES as any).diamond;
    } else if (text.includes('pica') || text.includes('pike')) {
      guide = (EXERCISE_GUIDES as any).pike || EXERCISE_GUIDES.pushups;
    } else if (text.includes('flexion') || text.includes('push') || text.includes('pecho')) {
      guide = EXERCISE_GUIDES.pushups;
    } else {
      // Fallback por índice únicamente si el texto no coincidió con ninguna categoría
      if (index === 0) guide = EXERCISE_GUIDES.pushups;
      else if (index === 1) guide = EXERCISE_GUIDES.squats;
      else if (index === 2) guide = (EXERCISE_GUIDES as any).pike || EXERCISE_GUIDES.pushups;
      else if (index === 3) guide = (EXERCISE_GUIDES as any).diamond || EXERCISE_GUIDES.pushups;
      else if (index === 4) guide = (EXERCISE_GUIDES as any).lunges || EXERCISE_GUIDES.squats;
      else guide = EXERCISE_GUIDES.pushups;
    }

    const isKneeProtected =
      user?.kneeFriendly === true ||
      (user?.weight || 70) >= 90 ||
      (user?.fitnessLevel || 'beginner') === 'beginner';

    let wasSwapped = false;
    if (isKneeProtected && HIGH_IMPACT_KNEE_IDS.has(guide.id)) {
      const kneeSafeKey = KNEE_SAFE_REPLACEMENTS[guide.id] || '3119';
      guide = resolveExerciseGuide(kneeSafeKey);
      wasSwapped = true;
    }

    // Garantía absoluta: si el ejercicio requiere equipo que el usuario no tiene, sustituirlo dentro de su arsenal
    if (!isExerciseAvailable(guide.imageKey, userEq)) {
      const altKey = getCompatibleAlternativeKey(guide.imageKey, userEq, isKneeProtected);
      guide = resolveExerciseGuide(altKey);
      wasSwapped = true;
    }

    // Ajuste por Zona de Castigo: incrementa un 50% la exigencia y recompensa
    const penaltyMultiplier = isPenaltyActive ? 1.5 : 1.0;
    const finalXp = Math.round((q.xpReward || (index >= 3 ? 130 : 120)) * penaltyMultiplier);
    const resolvedTitle = wasSwapped
      ? (q.title && String(q.title).includes(':')
          ? `${String(q.title).split(':')[0]}: ${guide.name}`
          : guide.name)
      : (q.title || guide.name);
    const finalTitle = isPenaltyActive ? `[Castigo] ${resolvedTitle}` : resolvedTitle;
    const finalReps = isPenaltyActive ? `${q.reps || guide.reps} (Exigencia x1.5)` : (q.reps || guide.reps);

    return {
      id: q.id || `quest_${index + 1}`,
      title: finalTitle,
      description: isPenaltyActive
        ? 'Directiva intensificada de la zona de castigo para restablecer tu racha.'
        : q.description || 'Completa esta misión para ganar XP y mejorar tus estadísticas.',
      category: q.category || 'exercise',
      xpReward: finalXp,
      statBoost: q.statBoost || { stat: (index === 1 || index === 4 ? 'agility' : 'strength'), value: (index >= 3 ? 2 : 1) },
      icon: '',
      completed: q.completed ?? false,
      exerciseKey: guide.id,
      exerciseName: wasSwapped ? guide.name : (q.exerciseName || guide.name),
      targetMuscles: wasSwapped ? guide.muscles : (q.targetMuscles || guide.muscles),
      sets: q.sets || guide.sets,
      reps: finalReps,
      instructions: wasSwapped ? guide.steps : (q.instructions || guide.steps),
      cortexAdvice: isPenaltyActive
        ? 'Protocolo de alta intensidad. Completa las repeticiones para no perder tu racha.'
        : (wasSwapped ? guide.cortexAdvice : (q.cortexAdvice || guide.cortexAdvice)),
    };
  };

  // Carga persistente de exactamente 5 misiones diarias
  const loadQuests = async () => {
    if (!user) return;
    const todayKey = getTodayDateKey();
    const userEq = user.equipment && user.equipment.length > 0 ? user.equipment : ['none'];
    const currentEqKey = [...userEq].sort().join(',');
    const questsKey = `@fitrise_daily_quests_${user.uid}_${todayKey}`;
    const questsEqKey = `@fitrise_daily_quests_eq_${user.uid}_${todayKey}`;
    const bonusKey = `@fitrise_daily_bonus_${user.uid}_${todayKey}`;

    setLoadingQuests(true);
    try {
      // 1. Verificar si ya fue reclamado el bono de hoy
      const storedBonus = await AsyncStorage.getItem(bonusKey);
      setBonusClaimed(storedBonus === 'true');

      // 2. Verificar si ya existen las 5 misiones guardadas para hoy y corresponden con el equipo actual
      const storedQuests = await AsyncStorage.getItem(questsKey);
      const storedEqKey = await AsyncStorage.getItem(questsEqKey);
      let preservedCompleted: boolean[] = [];

      if (storedQuests) {
        const parsed = JSON.parse(storedQuests);
        if (Array.isArray(parsed) && parsed.length === 5) {
          preservedCompleted = parsed.map((q: any) => Boolean(q?.completed));
          const allCompatible = parsed.every((q: any) =>
            isExerciseAvailable(q?.exerciseKey || 'pushups', userEq)
          );
          if (storedEqKey === currentEqKey && allCompatible) {
            setQuests(parsed);
            lastLoadedDateRef.current = todayKey;
            lastLoadedEquipmentRef.current = currentEqKey;
            setLoadingQuests(false);
            return;
          }
        }
      }

      // 3. Si no existen para hoy o cambió el equipamiento, generar las 5 misiones diarias del día
      let newQuests: Quest[] = [];
      try {
        if (userContext) {
          const raw = await generateDailyQuests(userContext);
          const jsonMatch = raw.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (Array.isArray(parsed) && parsed.length >= 5) {
              newQuests = parsed.slice(0, 5).map((q: any, i: number) => enrichQuest(q, i));
            }
          }
        }
      } catch (err) {
        console.warn('Usando misiones base predeterminadas:', err);
      }

      // Si Gemini no generó 5 o hubo error, generar 5 misiones procedurales con los 1,324 ejercicios
      if (newQuests.length < 5) {
        const proceduralQuests = generateProceduralDailyQuests(todayKey, {
          fitnessLevel: user?.fitnessLevel || 'beginner',
          level: user?.level || 1,
          equipment: userEq,
          weight: user?.weight,
          height: user?.height,
          kneeFriendly: user?.kneeFriendly,
        });
        newQuests = (proceduralQuests.length >= 5 ? proceduralQuests : DEFAULT_FIVE_QUESTS).map((q, i) =>
          enrichQuest(q, i)
        );
      }

      if (preservedCompleted.length === 5) {
        newQuests = newQuests.map((q, idx) => ({
          ...q,
          completed: preservedCompleted[idx] ?? q.completed,
        }));
      }

      setQuests(newQuests);
      lastLoadedDateRef.current = todayKey;
      lastLoadedEquipmentRef.current = currentEqKey;
      await Promise.all([
        AsyncStorage.setItem(questsKey, JSON.stringify(newQuests)),
        AsyncStorage.setItem(questsEqKey, currentEqKey),
      ]);
    } catch (err) {
      console.warn('Error cargando misiones diarias:', err);
      const proceduralQuests = generateProceduralDailyQuests(todayKey, {
        fitnessLevel: user?.fitnessLevel || 'beginner',
        level: user?.level || 1,
        equipment: userEq,
        weight: user?.weight,
        height: user?.height,
        kneeFriendly: user?.kneeFriendly,
      });
      const fallback = (proceduralQuests.length >= 5 ? proceduralQuests : DEFAULT_FIVE_QUESTS).map((q, i) =>
        enrichQuest(q, i)
      );
      setQuests(fallback);
      lastLoadedDateRef.current = todayKey;
      lastLoadedEquipmentRef.current = currentEqKey;
    } finally {
      setLoadingQuests(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadQuests();
    await refreshStreakStatus();
    setRefreshing(false);
  }, [user?.uid, refreshStreakStatus]);

  useEffect(() => {
    if (user?.uid) {
      loadQuests();
    }
  }, [user?.uid]);

  // Alternar estado de una misión (marcar / desmarcar) con bloqueo re-entrante y reversión exacta
  const handleToggleQuest = async (questId: string) => {
    const currentUser = useUserStore.getState().user;
    if (!currentUser) return;
    if (togglingQuestIdsRef.current.has(questId)) return;

    const quest = quests.find((q) => q.id === questId);
    if (!quest) return;

    togglingQuestIdsRef.current.add(questId);
    try {
      const isCompleting = !quest.completed;
      const todayKey = getTodayDateKey();
      const questsKey = `@fitrise_daily_quests_${currentUser.uid}_${todayKey}`;
      const bonusKey = `@fitrise_daily_bonus_${currentUser.uid}_${todayKey}`;

      let nextQuests: Quest[] = quests;

      if (isCompleting) {
        const res = await addXP(quest.xpReward, quest.statBoost?.stat as any);
        const latestUser = useUserStore.getState().user;
        await updateProfile({ questsCompleted: (latestUser?.questsCompleted || 0) + 1 });

        nextQuests = quests.map((q) =>
          q.id === questId
            ? {
                ...q,
                completed: true,
                awardedXP: res.xpApplied,
                awardedStatGain: Math.max(1, res.statApplied),
              }
            : q
        );
        setQuests(nextQuests);
        if (selectedQuest?.id === questId) {
          setSelectedQuest((prev) =>
            prev
              ? {
                  ...prev,
                  completed: true,
                  awardedXP: res.xpApplied,
                  awardedStatGain: Math.max(1, res.statApplied),
                }
              : null
          );
        }

        try {
          await AsyncStorage.setItem(questsKey, JSON.stringify(nextQuests));
        } catch {}

        Haptics.success();
        SoundEffects.playChime();

        const allCompleted = nextQuests.length === 5 && nextQuests.every((q) => q.completed);

        if (allCompleted) {
          await recordDailyQuestsCompleted(currentUser.uid);
          await StreakEngine.recordQuestsCompleted(currentUser.uid);
          await refreshStreakStatus();

          if (isPenaltyActive) {
            await resolvePenalty(currentUser.uid);
          }
          SoundEffects.playLevelUp();
          if (!bonusClaimed) {
            await addXP(300, 'discipline', true);
            try {
              await AsyncStorage.setItem(bonusKey, 'true');
            } catch {}
            setBonusClaimed(true);
            Haptics.triumph();
            setShowCompletionModal(true);
          }
        } else {
          await refreshStreakStatus();
        }
      } else {
        if (bonusClaimed) {
          useToastStore.getState().showSystemToast({
            tag: '[ BONO ASEGURADO ]',
            title: 'Las 5 misiones de hoy ya fueron completadas',
            tone: 'emerald',
          });
          return;
        }

        const revertXP = quest.awardedXP || quest.xpReward;
        const revertStat = quest.awardedStatGain || (quest.xpReward >= 100 ? 2 : 1);
        await addXP(-revertXP, quest.statBoost?.stat as any, true, revertStat);
        const latestUser = useUserStore.getState().user;
        await updateProfile({ questsCompleted: Math.max(0, (latestUser?.questsCompleted || 1) - 1) });

        nextQuests = quests.map((q) =>
          q.id === questId
            ? { ...q, completed: false, awardedXP: undefined, awardedStatGain: undefined }
            : q
        );
        setQuests(nextQuests);
        if (selectedQuest?.id === questId) {
          setSelectedQuest((prev) =>
            prev ? { ...prev, completed: false, awardedXP: undefined, awardedStatGain: undefined } : null
          );
        }

        try {
          await AsyncStorage.setItem(questsKey, JSON.stringify(nextQuests));
        } catch {}

        Haptics.light();
        await refreshStreakStatus();
      }
    } finally {
      togglingQuestIdsRef.current.delete(questId);
    }
  };

  const handleCompleteQuest = handleToggleQuest;

  const handleStartAdaptedWorkout = () => {
    if (!adaptiveWorkout) return;
    const rawCircuit = adaptiveWorkout.exercises.map((ex) => ({
      id: ex.id,
      name: ex.name,
      targetCount: ex.targetCount,
      repsLabel: ex.reps,
      imageKey: ex.imageKey,
      muscles: ex.muscles,
      sets: ex.sets,
      restTimeSeconds: 20,
      xpReward: Math.round(adaptiveWorkout.xpReward / adaptiveWorkout.exercises.length),
    }));
    const adaptedCircuit = adaptCircuitForUser(rawCircuit, {
      fitnessLevel: user?.fitnessLevel || 'beginner',
      level: user?.level || 1,
      equipment: user?.equipment && user.equipment.length > 0 ? user.equipment : ['none'],
      weight: user?.weight,
      height: user?.height,
      kneeFriendly: user?.kneeFriendly,
    });
    const circuitData: CustomCircuitData = {
      title: adaptiveWorkout.title,
      subtitle: adaptiveWorkout.subtitle,
      duration: adaptiveWorkout.estimatedMinutes,
      xpReward: adaptiveWorkout.xpReward,
      emoji: '⌚',
      circuit: adaptedCircuit,
    };
    setSmartwatchCircuitData(circuitData);
    setShowAdaptedCircuitModal(true);
  };

  const handleLaunchQuestPlayer = (quest: Quest) => {
    const parsedReps = parseInt((quest.reps || '12').match(/\d+/)?.[0] || '12', 10);
    const key = quest.exerciseKey || 'pushups';
    const guide = resolveExerciseGuide(key);
    const circuitData: CustomCircuitData = {
      title: quest.exerciseName || quest.title.replace(/^Misión \d+:\s*/, ''),
      subtitle: 'Misión Diaria del Sistema',
      duration: 6,
      xpReward: quest.xpReward,
      emoji: quest.icon || '⚔️',
      circuit: [
        {
          id: quest.id,
          name: quest.exerciseName || guide.name || quest.title,
          targetCount: Number.isFinite(parsedReps) && parsedReps > 0 ? parsedReps : 12,
          repsLabel: quest.reps || '12 reps',
          imageKey: key,
          muscles: quest.targetMuscles || guide.muscles || ['Cuerpo Completo'],
          sets: quest.sets || 3,
          restTimeSeconds: 20,
          xpReward: quest.xpReward,
        },
      ],
    };
    Haptics.medium();
    setActiveQuestCircuit({ questId: quest.id, data: circuitData });
  };

  const handleCompleteAdaptedCircuit = async (_dayNumber: number, xpReward: number) => {
    setShowAdaptedCircuitModal(false);
    if (xpReward > 0 && user?.uid) {
      await addXP(xpReward, 'vitality');
      await StreakEngine.recordRoutineCompleted(
        user.uid,
        adaptiveWorkout?.title || 'Circuito Bio-Nexo Adaptativo',
        xpReward,
        'dungeon'
      );
      await refreshStreakStatus();
      SoundEffects.playLevelUp();
      Haptics.triumph();
    }
  };

  const currentActivePlan = getActivePlan();
  const nextPendingPlanDay = currentActivePlan
    ? currentActivePlan.daysSchedule.find((d) => !completedDayNumbers.includes(d.dayNumber)) ||
      currentActivePlan.daysSchedule[0]
    : null;
  const activeDayNumber = nextPendingPlanDay?.dayNumber || 1;

  if (!user || !user.goals || user.goals.length === 0) {
    return (
      <SafeScreen style={[styles.safe, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.brand.primary} />
      </SafeScreen>
    );
  }

  const hours = new Date().getHours();
  const greeting = hours < 12 ? 'Buenos días' : hours < 18 ? 'Buenas tardes' : 'Buenas noches';
  const completedCount = quests.filter((q) => q.completed).length;
  const allQuestsCompleted = quests.length === 5 && completedCount === 5;
  const waterProgress = targetMl > 0 ? Math.min(100, Math.round((currentMl / targetMl) * 100)) : 0;
  const watchSteps = watchMetrics?.steps || 0;
  const watchStepGoal = watchMetrics?.stepGoal || 10000;
  const watchStepProgress = Math.min(100, Math.round((watchSteps / watchStepGoal) * 100));

  return (
    <SafeScreen style={styles.safe}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.brand.primary}
          />
        }
      >
        {/* Header Superior del Sistema */}
        <View style={styles.systemHeader}>
          <View style={styles.systemBadgeRow}>
            <View style={styles.systemLiveDot} />
            <Text style={styles.systemBadgeTag}>Estado del Cazador</Text>
          </View>

          {/* Acciones Rápidas: Consejo CORTEX y Cofre Diario */}
          <View style={styles.systemHeaderActions}>
            <TouchableOpacity
              style={[
                styles.systemCortexBtn,
                showCortexBubble && styles.systemCortexBtnActive,
              ]}
              onPress={() => {
                Haptics.light();
                if (showCortexBubble) {
                  dismissCortexBubble();
                } else {
                  triggerCortexBubble(8000);
                }
              }}
              activeOpacity={0.75}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={16}
                color={showCortexBubble ? Colors.text.inverse : Colors.text.secondary}
              />
              <Text
                style={[
                  styles.systemCortexBtnText,
                  showCortexBubble && styles.systemCortexBtnTextActive,
                ]}
              >
                Consejo
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.systemChestBtn,
                isDailyChestClaimedToday && styles.systemChestBtnClaimed,
              ]}
              onPress={() => {
                Haptics.light();
                setShowDailyChestModal(true);
              }}
              activeOpacity={0.75}
            >
              <Ionicons
                name={isDailyChestClaimedToday ? 'checkmark-circle-outline' : 'gift-outline'}
                size={16}
                color={isDailyChestClaimedToday ? Colors.brand.success : Colors.brand.gold}
              />
              <Text
                style={[
                  styles.systemChestBtnText,
                  isDailyChestClaimedToday && { color: Colors.brand.success },
                ]}
              >
                {isDailyChestClaimedToday ? 'Reclamado' : 'Cofre'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 1. Tarjeta de identidad del Cazador */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <TouchableOpacity
              style={styles.heroProfileRow}
              onPress={() => router.push('/(tabs)/profile')}
              activeOpacity={0.8}
            >
              <View style={styles.avatarWrapper}>
                {renderAvatarContent(user.avatar, user.name, 56)}
                <View style={styles.avatarLevelBadge}>
                  <Text style={styles.avatarLevelText}>{user.level}</Text>
                </View>
              </View>

              <View style={styles.heroUserTexts}>
                <Text style={styles.greetingText}>{greeting}</Text>
                <Text style={styles.userNameText} numberOfLines={1}>
                  {user.name}
                </Text>
                {currentTitle && (
                  <View style={styles.hunterTitlePill}>
                    <Ionicons name="ribbon-outline" size={14} color={currentTitle.color} />
                    <Text style={[styles.hunterTitleLabel, { color: currentTitle.color }]}>
                      {currentTitle.name}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>

            <View style={styles.heroBadgesCol}>
              <View style={styles.streakBadge}>
                <Ionicons name="flame-outline" size={16} color={Colors.brand.primary} />
                <Text style={styles.streakCount}>{user.streak}</Text>
                <Text style={styles.streakUnit}>días</Text>
              </View>
              {rank && <RankBadge rankKey={rank.key} size="sm" showLabel={false} />}
            </View>
          </View>
        </View>

        {/* 2. Zona de castigo */}
        {isPenaltyActive && (
          <View style={styles.penaltyBanner}>
            <View style={styles.penaltyHeaderRow}>
              <View style={styles.penaltySirenPill}>
                <Ionicons name="warning-outline" size={16} color={Colors.brand.danger} />
                <Text style={styles.penaltySirenText}>Zona de castigo</Text>
              </View>
              <Text style={styles.penaltyMultiplierText}>Recompensa x1.5</Text>
            </View>
            <Text style={styles.penaltyDesc}>
              Directivas previas omitidas. Misiones intensificadas temporalmente para salvar tu racha.
            </Text>
          </View>
        )}

        {/* 3. DIRECTIVA HERO DE HOY: 1-TOQUE DIRECTO (Don't Make Me Think) */}
        <TodayWorkoutCard
          activePlan={currentActivePlan || null}
          activePlanDay={activeDayNumber}
          isCompletedToday={streakStatus?.isRoutineCompleted ?? false}
          completedTitle={streakStatus?.completedRoutineTitle}
          onStartTodayWorkout={() => {
            setTodayCircuitAutoStart(false);
            setShowTodayPlanModal(true);
          }}
          onPreviewWorkout={() => {
            setTodayCircuitAutoStart(false);
            setShowTodayPlanModal(true);
          }}
          onExplorePlans={() => router.push('/(tabs)/workouts')}
        />

        {/* 4. PACTO DE RACHA: ESTADO RIGUROSO (MISIONES + RUTINA) */}
        <StreakStatusCard
          streak={user.streak}
          questsCompletedCount={completedCount}
          totalQuests={5}
          areQuestsCompleted={allQuestsCompleted}
          isRoutineCompleted={streakStatus?.isRoutineCompleted ?? false}
          routineTitle={streakStatus?.completedRoutineTitle}
          isPenaltyActive={isPenaltyActive}
          shieldsCount={streakStatus?.shieldsAvailable}
          isRestDay={streakStatus?.isRestDay}
          onPressQuests={() => {
            scrollViewRef.current?.scrollTo({
              y: Math.max(0, questsSectionYRef.current - 12),
              animated: true,
            });
          }}
          onPressRoutine={() => {
            if (currentActivePlan) {
              setTodayCircuitAutoStart(false);
              setShowTodayPlanModal(true);
            } else {
              router.push('/(tabs)/workouts');
            }
          }}
        />

        {/* Banner de Aviso: Plan Conquistado al 100% */}
        {isCurrentPlanCompleted() && (
          <TouchableOpacity
            style={styles.completedPlanNotice}
            onPress={() => router.push('/(tabs)/workouts')}
            activeOpacity={0.8}
          >
            <View style={styles.completedPlanNoticeIcon}>
              <Ionicons name="trophy" size={20} color="#F59E0B" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.completedPlanNoticeTitle}>Programa actual completado</Text>
              <Text style={styles.completedPlanNoticeSubtitle}>
                Has finalizado "{getActivePlan()?.title}". Toca para seleccionar un nuevo programa.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.brand.gold} />
          </TouchableOpacity>
        )}

        {/* 5. Misiones Diarias */}
        <View
          style={styles.questsCard}
          onLayout={(e) => {
            questsSectionYRef.current = e.nativeEvent.layout.y;
          }}
        >
          <View style={styles.questsHeader}>
            <View style={styles.questsTitleWrapper}>
              <View style={styles.questsTitleIconBox}>
                <Ionicons name="shield-checkmark-outline" size={18} color={Colors.text.secondary} />
              </View>
              <Text style={styles.questsTitle}>Misiones diarias</Text>
              <View
                style={[
                  styles.questProgressBadge,
                  allQuestsCompleted && styles.questProgressBadgeComplete,
                ]}
              >
                <Text
                  style={[
                    styles.questProgressText,
                    allQuestsCompleted && styles.questProgressTextComplete,
                  ]}
                >
                  {completedCount}/5
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => allQuestsCompleted && setShowCompletionModal(true)}
              disabled={!allQuestsCompleted}
              activeOpacity={0.7}
              style={[
                styles.bonusBadge,
                allQuestsCompleted && styles.bonusBadgeClaimed,
              ]}
            >
              <Ionicons
                name={allQuestsCompleted ? 'trophy-outline' : 'flash-outline'}
                size={14}
                color={allQuestsCompleted ? Colors.brand.success : Colors.brand.gold}
              />
              <Text
                style={[
                  styles.bonusBadgeText,
                  allQuestsCompleted && styles.bonusBadgeTextClaimed,
                ]}
              >
                {allQuestsCompleted ? '+300 XP reclamado' : '+300 XP bonus'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 5 Segmentos de Progreso Visual */}
          <View style={styles.segmentedProgressBar}>
            {quests.map((q, idx) => (
              <View
                key={idx}
                style={[
                  styles.progressSegment,
                  q.completed && styles.progressSegmentDone,
                ]}
              />
            ))}
          </View>

          {/* Lista de Misiones */}
          {loadingQuests ? (
            <View style={styles.questsLoadingBox}>
              <ActivityIndicator color={Colors.brand.primary} size="small" />
              <Text style={styles.questsLoadingText}>Sincronizando directivas con CORTEX...</Text>
            </View>
          ) : (
            <View style={styles.questsList}>
              {quests.map((quest) => {
                const displayTitle = quest.title.replace(/^Misión \d+:\s*/, '');
                return (
                  <TouchableOpacity
                    key={quest.id}
                    style={[
                      styles.questItem,
                      quest.completed && styles.questItemDone,
                    ]}
                    onPress={() => setSelectedQuest(quest)}
                    activeOpacity={0.78}
                  >
                    {/* Botón Dedicado de Check (Toque Rápido con hitSlop amplio) */}
                    <TouchableOpacity
                      style={[
                        styles.questCheckButton,
                        quest.completed && styles.questCheckButtonDone,
                      ]}
                      onPress={(e) => {
                        e.stopPropagation?.();
                        handleToggleQuest(quest.id);
                      }}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
                      activeOpacity={0.7}
                      accessibilityLabel={quest.completed ? 'Desmarcar misión' : 'Completar misión'}
                    >
                      {quest.completed ? (
                        <Ionicons name="checkmark" size={18} color={Colors.text.inverse} />
                      ) : (
                        <View style={styles.questCheckInnerRing} />
                      )}
                    </TouchableOpacity>

                    {/* Directiva, Series y Recompensa sin aplastar el título */}
                    <View style={styles.questTexts}>
                      <Text
                        style={[
                          styles.questTitleText,
                          quest.completed && styles.questTitleTextDone,
                        ]}
                        numberOfLines={1}
                      >
                        {displayTitle}
                      </Text>
                      <View style={styles.questMetaRow}>
                        <Text style={styles.questSubtitleText} numberOfLines={1}>
                          {quest.sets ? `${quest.sets} series • ` : ''}
                          {quest.reps || ''}
                        </Text>
                        <View
                          style={[
                            styles.questRewardPill,
                            quest.completed && styles.questRewardPillDone,
                          ]}
                        >
                          <Text
                            style={[
                              styles.questRewardPillText,
                              quest.completed && styles.questRewardPillTextDone,
                            ]}
                          >
                            {quest.completed ? `+${quest.xpReward} XP completado` : `+${quest.xpReward} XP`}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Botón Directo al Reproductor Unificado */}
                    <TouchableOpacity
                      style={[styles.questPlayBtn, quest.completed && styles.questPlayBtnDone]}
                      onPress={(e) => {
                        e.stopPropagation?.();
                        handleLaunchQuestPlayer(quest);
                      }}
                      hitSlop={{ top: 10, bottom: 10, left: 8, right: 10 }}
                      activeOpacity={0.7}
                      accessibilityLabel="Iniciar ejercicio guiado"
                    >
                      <Ionicons
                        name={quest.completed ? 'refresh' : 'play'}
                        size={14}
                        color={quest.completed ? '#10B981' : Colors.text.inverse}
                      />
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* 6. TELEMETRÍA TÁCTICA RÁPIDA: HIDRATACIÓN Y BIO-NEXO */}
        <View style={styles.telemetryGrid}>
          {/* Card Hidratación (Sin tap accidental en tarjeta completa) */}
          <View style={styles.telemetryCard}>
            <View style={styles.telemetryCardTop}>
              <View style={styles.telemetryIconContainerWater}>
                <Ionicons name="water" size={18} color={Colors.brand.primary} />
              </View>
              <View style={styles.telemetryTagWater}>
                <Text style={styles.telemetryTagWaterText}>{waterProgress}%</Text>
              </View>
            </View>

            <Text style={styles.telemetryCardLabel}>Hidratación</Text>

            <View style={styles.telemetryMetricRow}>
              <Text style={styles.telemetryPrimaryValue}>{currentMl.toLocaleString()}</Text>
              <Text style={styles.telemetrySecondaryValue}> / {targetMl.toLocaleString()} ml</Text>
            </View>

            <View style={styles.telemetryProgressBarTrack}>
              <View style={[styles.telemetryProgressBarFillWater, { width: `${waterProgress}%` }]} />
            </View>

            {/* Chips de Registro Rápido: Vaso 250ml / Botella 500ml + Deshacer visible */}
            <View style={styles.hydrationChipsRow}>
              <TouchableOpacity
                style={styles.hydrationChipBtn}
                onPress={() => {
                  if (user?.uid) {
                    SoundEffects.playWaterDrop();
                    drinkCup(user.uid);
                  }
                }}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                activeOpacity={0.7}
              >
                <Ionicons name="water-outline" size={13} color={Colors.brand.primary} />
                <Text style={styles.hydrationChipText}>+250 ml</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.hydrationChipBtn}
                onPress={() => {
                  if (user?.uid) {
                    SoundEffects.playWaterDrop();
                    drinkCups(user.uid, 2);
                  }
                }}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                activeOpacity={0.7}
              >
                <Ionicons name="flask-outline" size={13} color={Colors.brand.primary} />
                <Text style={styles.hydrationChipText}>+500 ml</Text>
              </TouchableOpacity>
            </View>

            {cupsDrank > 0 && (
              <TouchableOpacity
                style={styles.hydrationUndoBtn}
                onPress={() => {
                  if (user?.uid) {
                    Haptics.light();
                    undoCup(user.uid);
                  }
                }}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-undo-outline" size={12} color={Colors.text.muted} />
                <Text style={styles.hydrationUndoText}>Deshacer último vaso</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Card Bio-Nexo (Smartwatch) */}
          <TouchableOpacity
            style={styles.telemetryCard}
            onPress={() => setShowSmartwatchModal(true)}
            activeOpacity={0.8}
          >
            <View style={styles.telemetryCardTop}>
              <View style={styles.telemetryIconContainerWatch}>
                <Ionicons name="watch-outline" size={18} color="#10B981" />
              </View>
                <View style={styles.watchStatusPill}>
                  <View style={[styles.watchStatusDot, isWatchConnected && styles.watchStatusDotActive]} />
                  <Text style={[styles.watchStatusText, isWatchConnected && styles.watchStatusTextActive]}>
                    {isWatchConnected ? 'Conectado' : 'Sin vínculo'}
                  </Text>
                </View>
            </View>

            <Text style={styles.telemetryCardLabel}>Bio-Nexo Reloj</Text>

            {isWatchConnected ? (
              <>
                <View style={styles.telemetryMetricRow}>
                  <Text style={styles.telemetryPrimaryValue}>{watchSteps.toLocaleString()}</Text>
                  <Text style={styles.telemetrySecondaryValue}> pasos</Text>
                </View>
                <View style={styles.telemetryProgressBarTrack}>
                  <View style={[styles.telemetryProgressBarFillWatch, { width: `${watchStepProgress}%` }]} />
                </View>
                <View style={styles.telemetryActionBtn}>
                  <Ionicons name="heart" size={14} color="#EF4444" />
                  <Text style={styles.telemetryActionBtnText}>
                    {watchMetrics.currentHeartRate} BPM • {watchMetrics.activeCalories} kcal
                  </Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.telemetryMetricRow}>
                  <Text style={styles.telemetryPrimaryValue}>Desconectado</Text>
                </View>
                <View style={styles.telemetryProgressBarTrack}>
                  <View style={[styles.telemetryProgressBarFillWatch, { width: '0%' }]} />
                </View>
                <View style={styles.telemetryActionBtn}>
                  <Ionicons name="bluetooth" size={15} color="#10B981" />
                  <Text style={[styles.telemetryActionBtnText, { color: '#10B981' }]}>Vincular reloj</Text>
                </View>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* 💬 Burbuja Flotante Táctica CORTEX (Esquina Superior Derecha) */}
      {showCortexBubble && (
        <Animated.View
          style={[
            styles.floatingCortexBubble,
            {
              top: insets.top + 48,
              opacity: bubbleAnim,
              transform: [
                {
                  translateY: bubbleAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-16, 0],
                  }),
                },
                {
                  scale: bubbleAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.88, 1],
                  }),
                },
              ],
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.floatingBubbleContainer}>
            {/* Puntero de Chat / Arrow en la esquina superior derecha */}
            <View style={styles.floatingBubbleArrow} />

            <TouchableOpacity
              style={styles.floatingBubbleCard}
              activeOpacity={0.9}
              onPress={() => {
                Haptics.light();
                dismissCortexBubble();
                router.push('/(tabs)/tutor');
              }}
            >
              {/* Header de la Burbuja */}
              <View style={styles.floatingBubbleHeader}>
                <View style={styles.floatingBubbleTitleRow}>
                  <View style={styles.floatingBubbleLiveDot} />
                  <Text style={styles.floatingBubbleTitle}>Consejo de CORTEX</Text>
                </View>

                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation?.();
                    Haptics.light();
                    dismissCortexBubble();
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={styles.floatingBubbleCloseBtn}
                >
                  <Ionicons name="close" size={13} color="#94A3B8" />
                </TouchableOpacity>
              </View>

              {/* Mensaje de Consejo */}
              <Text style={styles.floatingBubbleBody} numberOfLines={4}>
                "{cortexTip}"
              </Text>

              {/* Footer con llamada a la acción */}
              <View style={styles.floatingBubbleFooter}>
                <Ionicons name="chatbubbles-outline" size={12} color={Colors.brand.primary} />
                <Text style={styles.floatingBubbleHint}>Toca para abrir Tutor ›</Text>
              </View>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* Ventana Táctica de Misión Diaria (Pulsación larga o guía técnica) */}
      {selectedQuest && (
        <QuestDetailModal
          quest={selectedQuest}
          visible={!!selectedQuest}
          onClose={() => setSelectedQuest(null)}
          onComplete={handleCompleteQuest}
        />
      )}

      {/* Reproductor Unificado para Misión Individual */}
      <PlanCircuitModal
        visible={!!activeQuestCircuit}
        customCircuit={activeQuestCircuit?.data || null}
        autoStart={true}
        skipInternalCircuitLog={true}
        onClose={() => setActiveQuestCircuit(null)}
        onCompleteDay={async () => {
          const targetId = activeQuestCircuit?.questId;
          setActiveQuestCircuit(null);
          if (targetId) {
            const q = quests.find((item) => item.id === targetId);
            if (q && !q.completed) {
              await handleToggleQuest(targetId);
            }
          }
        }}
      />

      {/* Modal de Felicitación al Completar las 5 Misiones */}
      <DailyCompletionModal
        visible={showCompletionModal}
        onClose={() => setShowCompletionModal(false)}
        bonusXP={300}
        isRoutineCompleted={streakStatus?.isRoutineCompleted ?? false}
      />

      {/* Modal de Calibración de Peso Semanal */}
      <WeeklyWeightModal
        visible={showWeeklyWeightModal}
        onClose={() => setShowWeeklyWeightModal(false)}
      />

      {/* Modal de Gestión y Sincronización Smartwatch */}
      <SmartwatchSyncModal
        visible={showSmartwatchModal}
        onClose={() => setShowSmartwatchModal(false)}
        onStartAdaptedWorkout={handleStartAdaptedWorkout}
      />

      {/* Modal de Circuito Adaptado por Smartwatch */}
      <PlanCircuitModal
        visible={showAdaptedCircuitModal}
        customCircuit={smartwatchCircuitData}
        autoStart={false}
        skipInternalCircuitLog={true}
        onClose={() => setShowAdaptedCircuitModal(false)}
        onCompleteDay={handleCompleteAdaptedCircuit}
      />

      {/* Modal de Circuito de Entrenamiento Diario (Lanzador Directo desde Home) */}
      <PlanCircuitModal
        visible={showTodayPlanModal}
        plan={currentActivePlan || null}
        dayNumber={activeDayNumber}
        autoStart={todayCircuitAutoStart}
        skipInternalCircuitLog={true}
        onClose={() => setShowTodayPlanModal(false)}
        onCompleteDay={async (dayNum, _xpReward, primaryStat) => {
          setShowTodayPlanModal(false);
          if (currentActivePlan) {
            await completePlanDay(dayNum, primaryStat);
            await refreshStreakStatus();
          }
        }}
      />

      {/* Modal de Suministros Diarios del Sistema Solo Leveling */}
      <DailyRewardChestModal
        visible={showDailyChestModal}
        onClose={() => setShowDailyChestModal(false)}
        onClaimed={async () => {
          setIsDailyChestClaimedToday(true);
          await refreshStreakStatus();
        }}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },

  // Header del Sistema
  systemHeader: {
    marginBottom: -4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  systemHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  systemCortexBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    minHeight: 36,
    paddingVertical: 8,
  },
  systemCortexBtnActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  systemCortexBtnText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  systemCortexBtnTextActive: {
    color: Colors.text.inverse,
  },
  systemChestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    minHeight: 36,
    paddingVertical: 8,
  },
  systemChestBtnClaimed: {
    borderColor: Colors.border,
  },
  systemChestBtnText: {
    color: Colors.brand.gold,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  hydrationChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  hydrationChipBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    minHeight: 36,
    paddingVertical: 8,
  },
  hydrationChipText: {
    color: Colors.text.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  hydrationUndoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    marginTop: 4,
  },
  hydrationUndoText: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.regular,
  },
  systemBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignSelf: 'flex-start',
  },
  systemLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.brand.primary,
  },
  systemBadgeTag: {
    color: Colors.text.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  systemBadgeSub: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.regular,
  },

  // 1. HERO HUD DEL CAZADOR
  heroCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarLevelBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: Colors.bg.primary,
  },
  avatarLevelText: {
    color: Colors.text.inverse,
    fontSize: 12,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  heroUserTexts: {
    flex: 1,
    gap: 4,
  },
  greetingText: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  userNameText: {
    color: Colors.text.primary,
    fontSize: 20,
    fontFamily: Fonts.semibold,
  },
  hunterTitlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  hunterTitleLabel: {
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  heroBadgesCol: {
    alignItems: 'flex-end',
    gap: 8,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  streakCount: {
    color: Colors.brand.primary,
    fontSize: 15,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  streakUnit: { color: Colors.text.secondary, fontSize: 12, fontFamily: Fonts.regular },

  // Barra XP
  xpSection: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  xpHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  xpRankLabel: {
    color: Colors.text.light,
    fontSize: 13,
    fontFamily: Fonts.medium,
  },
  xpPointsValue: {
    color: Colors.brand.primary,
    fontSize: 13,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  xpTrack: {
    height: 8,
    backgroundColor: Colors.bg.elevated,
    borderRadius: 4,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: Colors.brand.primary,
    borderRadius: 4,
  },

  // 2. PENALTY BANNER
  penaltyBanner: {
    backgroundColor: 'rgba(229, 72, 77, 0.10)',
    borderRadius: Radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(229, 72, 77, 0.35)',
    gap: 8,
  },
  penaltyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  penaltySirenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  penaltySirenText: {
    color: Colors.brand.danger,
    fontSize: 13,
    fontFamily: Fonts.semibold,
  },
  penaltyMultiplierText: {
    color: Colors.brand.gold,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  penaltyDesc: {
    color: Colors.text.secondary,
    fontSize: 13,
    lineHeight: 20,
  },

  // AVISO DE PLAN CONQUISTADO
  completedPlanNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(224, 177, 76, 0.35)',
    padding: Spacing.base,
    gap: 12,
    marginBottom: Spacing.md,
  },
  completedPlanNoticeIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg.elevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedPlanNoticeTitle: {
    color: Colors.brand.gold,
    fontSize: 13,
    fontFamily: Fonts.semibold,
  },
  completedPlanNoticeSubtitle: {
    color: Colors.text.secondary,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },

  // 3. BURBUJA FLOTANTE CORTEX
  floatingCortexBubble: {
    position: 'absolute',
    right: 16,
    zIndex: 9999,
    maxWidth: 292,
    width: '84%',
  },
  floatingBubbleContainer: {
    position: 'relative',
  },
  floatingBubbleArrow: {
    position: 'absolute',
    top: -6,
    right: 100,
    width: 12,
    height: 12,
    backgroundColor: Colors.bg.elevated,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: Colors.border,
    transform: [{ rotate: '45deg' }],
    zIndex: 10,
  },
  floatingBubbleCard: {
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.lg,
    borderTopRightRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  floatingBubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  floatingBubbleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  floatingBubbleLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.brand.primary,
  },
  floatingBubbleTitle: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  floatingBubbleCloseBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBubbleBody: {
    color: Colors.text.primary,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: Fonts.regular,
  },
  floatingBubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  floatingBubbleHint: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },

  // 4. TELEMETRÍA: HIDRATACIÓN + SMARTWATCH
  telemetryGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  telemetryCard: {
    flex: 1,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  telemetryCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  telemetryIconContainerWater: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryIconContainerWatch: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryTagWater: {
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  telemetryTagWaterText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  watchStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  watchStatusPillActive: {
    backgroundColor: Colors.bg.elevated,
  },
  watchStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.text.muted,
  },
  watchStatusDotActive: {
    backgroundColor: Colors.brand.success,
  },
  watchStatusText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  watchStatusTextActive: {
    color: Colors.brand.success,
  },
  telemetryCardLabel: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    marginTop: 4,
  },
  telemetryMetricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  telemetryPrimaryValue: {
    color: Colors.text.primary,
    fontSize: 18,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  telemetrySecondaryValue: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  telemetryProgressBarTrack: {
    height: 8,
    backgroundColor: Colors.bg.elevated,
    borderRadius: 4,
    overflow: 'hidden',
    marginVertical: 4,
  },
  telemetryProgressBarFillWater: {
    height: '100%',
    backgroundColor: Colors.brand.primary,
    borderRadius: 4,
  },
  telemetryProgressBarFillWatch: {
    height: '100%',
    backgroundColor: Colors.brand.success,
    borderRadius: 4,
  },
  telemetryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    marginTop: 4,
  },
  telemetryActionBtnText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },

  // 5. MISIONES DIARIAS
  questsCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  questsHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  questsTitleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  questsTitleIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questsTitle: {
    color: Colors.text.primary,
    fontSize: 16,
    fontFamily: Fonts.semibold,
  },
  questProgressBadge: {
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  questProgressBadgeComplete: {
    borderColor: 'rgba(76, 195, 138, 0.35)',
  },
  questProgressText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  questProgressTextComplete: {
    color: Colors.brand.success,
  },
  bonusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bonusBadgeClaimed: {
    borderColor: 'rgba(76, 195, 138, 0.35)',
  },
  bonusBadgeText: {
    color: Colors.brand.gold,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  bonusBadgeTextClaimed: {
    color: Colors.brand.success,
  },
  segmentedProgressBar: {
    flexDirection: 'row',
    gap: 4,
    height: 4,
    marginVertical: 4,
  },
  progressSegment: {
    flex: 1,
    height: '100%',
    backgroundColor: Colors.bg.elevated,
    borderRadius: 2,
  },
  progressSegmentDone: {
    backgroundColor: Colors.brand.primary,
  },
  questsLoadingBox: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  questsLoadingText: {
    color: Colors.text.muted,
    fontSize: 12,
  },
  questsList: {
    gap: 8,
  },
  questItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  questItemDone: {
    backgroundColor: 'rgba(76, 195, 138, 0.08)',
    borderColor: 'rgba(76, 195, 138, 0.25)',
  },
  questCheckButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.text.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questCheckButtonDone: {
    backgroundColor: Colors.brand.success,
    borderColor: Colors.brand.success,
  },
  questCheckInnerRing: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  questContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  questIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questTexts: {
    flex: 1,
    gap: 4,
  },
  questMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  questTitleText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontFamily: Fonts.medium,
  },
  questTitleTextDone: {
    color: Colors.text.muted,
    textDecorationLine: 'line-through',
  },
  questSubtitleText: {
    color: Colors.text.secondary,
    fontSize: 12,
    flexShrink: 1,
  },
  questRewardPill: {
    backgroundColor: Colors.bg.card,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  questRewardPillDone: {
    backgroundColor: 'rgba(76, 195, 138, 0.12)',
  },
  questRewardPillText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  questRewardPillTextDone: {
    color: Colors.brand.success,
  },
  questPlayBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questPlayBtnDone: {
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: 'rgba(76, 195, 138, 0.35)',
  },
});
