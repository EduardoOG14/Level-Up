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
  getBodyweightAlternativeKey,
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
  const [todayCircuitAutoStart, setTodayCircuitAutoStart] = useState(true);
  const [activeQuestCircuit, setActiveQuestCircuit] = useState<{ questId: string; data: CustomCircuitData } | null>(null);
  const [cortexTip, setCortexTip] = useState<string>(
    'Controla la cadencia excéntrica en cada repetición para potenciar la hipertrofia y la fortaleza neural. ⚡'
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
      refreshStreakStatus();
      checkDailyChestStatus();
      if (user?.uid) {
        loadTodayWater(user.uid);
        usePlanStore.getState().syncCortexDailyDirective(user);
        if (lastLoadedDateRef.current !== todayKey) {
          lastLoadedDateRef.current = todayKey;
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

  // Pulso continuo del Sistema Solo Leveling (nativo en hilo UI con opacity/scale)
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const liveScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.25],
  });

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
        guide = resolveExerciseGuide('1511');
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

    // Garantía absoluta: si el ejercicio requiere equipo que el usuario no tiene, sustituirlo por peso corporal
    if (!isExerciseAvailable(guide.imageKey, userEq)) {
      const altKey = getBodyweightAlternativeKey(guide.imageKey, user?.kneeFriendly);
      guide = (EXERCISE_GUIDES as any)[altKey] || EXERCISE_GUIDES.pushups;
    }

    // Ajuste por Zona de Castigo: incrementa un 50% la exigencia y recompensa
    const penaltyMultiplier = isPenaltyActive ? 1.5 : 1.0;
    const finalXp = Math.round((q.xpReward || (index >= 3 ? 130 : 120)) * penaltyMultiplier);
    const finalTitle = isPenaltyActive ? `⚠️ [CASTIGO] ${q.title || guide.name}` : (q.title || guide.name);
    const finalReps = isPenaltyActive ? `${q.reps || guide.reps} (Exigencia x1.5)` : (q.reps || guide.reps);

    return {
      id: q.id || `quest_${index + 1}`,
      title: finalTitle,
      description: isPenaltyActive
        ? 'Directiva intensificada de la Zona de Castigo para restablecer tu racha de cazador.'
        : q.description || 'Completa este protocolo táctico para ganar XP y mejorar tus estadísticas.',
      category: q.category || 'exercise',
      xpReward: finalXp,
      statBoost: q.statBoost || { stat: (index === 1 || index === 4 ? 'agility' : 'strength'), value: (index >= 3 ? 2 : 1) },
      icon: isPenaltyActive ? '🚨' : (q.icon || (index === 0 ? '⚔️' : index === 1 ? '🦵' : index === 2 ? '💪' : index === 3 ? '💎' : '⚡')),
      completed: q.completed ?? false,
      exerciseKey: guide.id,
      exerciseName: q.exerciseName || guide.name,
      targetMuscles: q.targetMuscles || guide.muscles,
      sets: q.sets || guide.sets,
      reps: finalReps,
      instructions: q.instructions || guide.steps,
      cortexAdvice: isPenaltyActive
        ? 'Protocolo de alta intensidad. Completa las repeticiones para no perder tu racha.'
        : q.cortexAdvice || guide.cortexAdvice,
    };
  };

  // Carga persistente de exactamente 5 misiones diarias
  const loadQuests = async () => {
    if (!user) return;
    const todayKey = getTodayDateKey();
    const questsKey = `@fitrise_daily_quests_${user.uid}_${todayKey}`;
    const bonusKey = `@fitrise_daily_bonus_${user.uid}_${todayKey}`;

    setLoadingQuests(true);
    try {
      // 1. Verificar si ya fue reclamado el bono de hoy
      const storedBonus = await AsyncStorage.getItem(bonusKey);
      setBonusClaimed(storedBonus === 'true');

      // 2. Verificar si ya existen las 5 misiones guardadas para hoy
      const storedQuests = await AsyncStorage.getItem(questsKey);
      if (storedQuests) {
        const parsed = JSON.parse(storedQuests);
        if (Array.isArray(parsed) && parsed.length === 5) {
          setQuests(parsed);
          setLoadingQuests(false);
          return;
        }
      }

      // 3. Si no existen para hoy, generar las 5 misiones diarias del día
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
          equipment: user?.equipment || ['none'],
          weight: user?.weight,
          height: user?.height,
          kneeFriendly: user?.kneeFriendly,
        });
        newQuests = (proceduralQuests.length >= 5 ? proceduralQuests : DEFAULT_FIVE_QUESTS).map((q, i) =>
          enrichQuest(q, i)
        );
      }

      setQuests(newQuests);
      lastLoadedDateRef.current = todayKey;
      await AsyncStorage.setItem(questsKey, JSON.stringify(newQuests));
    } catch (err) {
      console.warn('Error cargando misiones diarias:', err);
      const proceduralQuests = generateProceduralDailyQuests(todayKey, {
        fitnessLevel: user?.fitnessLevel || 'beginner',
        level: user?.level || 1,
        equipment: user?.equipment || ['none'],
        weight: user?.weight,
        height: user?.height,
        kneeFriendly: user?.kneeFriendly,
      });
      const fallback = (proceduralQuests.length >= 5 ? proceduralQuests : DEFAULT_FIVE_QUESTS).map((q, i) =>
        enrichQuest(q, i)
      );
      setQuests(fallback);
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
    const circuitData: CustomCircuitData = {
      title: adaptiveWorkout.title,
      subtitle: adaptiveWorkout.subtitle,
      duration: adaptiveWorkout.estimatedMinutes,
      xpReward: adaptiveWorkout.xpReward,
      emoji: '⌚',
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
        {/* Header Superior del Sistema Solo Leveling */}
        <View style={styles.systemHeader}>
          <View style={styles.systemBadgeRow}>
            <Animated.View style={[styles.systemLiveDot, { transform: [{ scale: liveScale }] }]} />
            <Text style={styles.systemBadgeTag}>Estado del Cazador</Text>
          </View>

          {/* Acciones Rápidas del Cazador: CORTEX Bubble y Cofre Diario */}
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
                name="chatbubble-ellipses"
                size={13}
                color={showCortexBubble ? Colors.text.inverse : Colors.brand.primary}
              />
              <Text
                style={[
                  styles.systemCortexBtnText,
                  showCortexBubble && styles.systemCortexBtnTextActive,
                ]}
              >
                CORTEX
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
              <Text style={styles.systemChestBtnEmoji}>
                {isDailyChestClaimedToday ? '💎' : '🎁'}
              </Text>
              <Text style={styles.systemChestBtnText}>
                {isDailyChestClaimedToday ? 'Reclamado' : 'Cofre'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 1. HERO CARD DEL CAZADOR (Espacio Optimizado sin Barra XP) */}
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
                <Text style={styles.greetingText}>{greeting},</Text>
                <Text style={styles.userNameText} numberOfLines={1}>
                  {user.name} ⚡
                </Text>
                {currentTitle && (
                  <View style={[styles.hunterTitlePill, { borderColor: currentTitle.color + '55' }]}>
                    <Text style={styles.hunterTitleEmoji}>{currentTitle.badgeEmoji}</Text>
                    <Text style={[styles.hunterTitleLabel, { color: currentTitle.color }]}>
                      {currentTitle.name}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>

            <View style={styles.heroBadgesCol}>
              <View style={styles.streakBadge}>
                <Text style={styles.streakIcon}>🔥</Text>
                <Text style={styles.streakCount}>{user.streak}</Text>
                <Text style={styles.streakUnit}>días</Text>
              </View>
              {rank && <RankBadge rankKey={rank.key} size="sm" showLabel={false} />}
            </View>
          </View>
        </View>

        {/* 2. ZONA DE CASTIGO (Solo si está activa) */}
        {isPenaltyActive && (
          <View style={styles.penaltyBanner}>
            <View style={styles.penaltyHeaderRow}>
              <View style={styles.penaltySirenPill}>
                <Ionicons name="warning" size={13} color="#EF4444" />
                <Text style={styles.penaltySirenText}>ZONA DE CASTIGO</Text>
              </View>
              <Text style={styles.penaltyMultiplierText}>RECOMPENSA x1.5</Text>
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
            setTodayCircuitAutoStart(true);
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
              setTodayCircuitAutoStart(true);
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
              <Text style={styles.completedPlanNoticeTitle}>¡PROGRAMA ACTUAL CONQUISTADO! 🏆</Text>
              <Text style={styles.completedPlanNoticeSubtitle}>
                Has finalizado "{getActivePlan()?.title}". Toca para seleccionar tu nuevo programa en Entrenamiento.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#F59E0B" />
          </TouchableOpacity>
        )}

        {/* 5. PROTOCOLO DE MISIONES DIARIAS */}
        <View
          style={styles.questsCard}
          onLayout={(e) => {
            questsSectionYRef.current = e.nativeEvent.layout.y;
          }}
        >
          <View style={styles.questsHeader}>
            <View style={styles.questsTitleWrapper}>
              <View style={styles.questsTitleIconBox}>
                <Ionicons name="shield-checkmark" size={18} color={Colors.brand.primary} />
              </View>
              <Text style={styles.questsTitle}>Misiones Diarias</Text>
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
              <Text
                style={[
                  styles.bonusBadgeText,
                  allQuestsCompleted && styles.bonusBadgeTextClaimed,
                ]}
              >
                {allQuestsCompleted ? '👑 +300 XP Reclamado' : '⚡ +300 XP Bonus'}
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
                        {quest.icon ? `${quest.icon} ` : ''}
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
                            {quest.completed ? `✓ +${quest.xpReward} XP` : `+${quest.xpReward} XP`}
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
              <View style={[styles.watchStatusPill, isWatchConnected && styles.watchStatusPillActive]}>
                <View style={[styles.watchStatusDot, isWatchConnected && styles.watchStatusDotActive]} />
                <Text style={[styles.watchStatusText, isWatchConnected && styles.watchStatusTextActive]}>
                  {isWatchConnected ? 'ONLINE' : 'LINK'}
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
                  <Animated.View
                    style={[
                      styles.floatingBubbleLiveDot,
                      { transform: [{ scale: liveScale }] },
                    ]}
                  />
                  <Text style={styles.floatingBubbleTitle}>CORTEX // DIRECTIVA</Text>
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
        autoStart={true}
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
    paddingTop: 14,
    paddingBottom: 36,
    gap: 16,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },

  // Header del Sistema Solo Leveling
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
    gap: 6,
  },
  systemCortexBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.full,
    paddingHorizontal: 11,
    minHeight: 36,
    paddingVertical: 6,
  },
  systemCortexBtnActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  systemCortexBtnText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.3,
  },
  systemCortexBtnTextActive: {
    color: Colors.text.inverse,
  },
  systemChestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    borderRadius: Radius.full,
    paddingHorizontal: 11,
    minHeight: 36,
    paddingVertical: 6,
  },
  systemChestBtnClaimed: {
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  systemChestBtnEmoji: {
    fontSize: 12,
  },
  systemChestBtnText: {
    color: Colors.brand.gold,
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.3,
  },
  hydrationChipsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  hydrationChipBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.full,
    minHeight: 38,
    paddingVertical: 7,
  },
  hydrationChipText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  hydrationUndoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    marginTop: 2,
  },
  hydrationUndoText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.medium,
  },
  systemBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  systemLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.brand.primary,
  },
  systemBadgeTag: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },
  systemBadgeSub: {
    color: Colors.text.muted,
    fontSize: 10,
    fontFamily: Fonts.medium,
  },

  // 1. HERO HUD DEL CAZADOR (El Sistema)
  heroCard: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.2,
    borderColor: Colors.borderAccent,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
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
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: Colors.bg.primary,
  },
  avatarLevelText: {
    color: Colors.text.inverse,
    fontSize: 11,
    fontFamily: Fonts.extrabold,
  },
  heroUserTexts: {
    flex: 1,
    gap: 3,
  },
  greetingText: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontFamily: Fonts.medium,
  },
  userNameText: {
    color: '#FFFFFF',
    fontSize: 21,
    fontFamily: Fonts.bold,
  },
  hunterTitlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.full,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  hunterTitleEmoji: {
    fontSize: 12,
  },
  hunterTitleLabel: {
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
  },
  heroBadgesCol: {
    alignItems: 'flex-end',
    gap: 10,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  streakIcon: { fontSize: 15 },
  streakCount: { color: Colors.brand.primary, fontSize: 15, fontFamily: Fonts.bold },
  streakUnit: { color: Colors.text.secondary, fontSize: 11, fontFamily: Fonts.medium },

  // Barra XP
  xpSection: {
    backgroundColor: Colors.bg.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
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
    fontSize: 12.5,
    fontFamily: Fonts.semibold,
  },
  xpPointsValue: {
    color: Colors.brand.primary,
    fontSize: 12.5,
    fontFamily: Fonts.bold,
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
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#EF4444',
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
    gap: 7,
  },
  penaltySirenText: {
    color: '#EF4444',
    fontSize: 13,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  penaltyMultiplierText: {
    color: '#F59E0B',
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  penaltyDesc: {
    color: '#E2E8F0',
    fontSize: 12.5,
    lineHeight: 18,
  },

  // AVISO DE PLAN CONQUISTADO
  completedPlanNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    padding: Spacing.md,
    gap: 12,
    marginBottom: Spacing.md,
  },
  completedPlanNoticeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedPlanNoticeTitle: {
    color: '#F59E0B',
    fontSize: 12,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.6,
  },
  completedPlanNoticeSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },

  // 3. BURBUJA FLOTANTE TÁCTICA CORTEX
  floatingCortexBubble: {
    position: 'absolute',
    right: 14,
    zIndex: 9999,
    maxWidth: 290,
    width: '84%',
  },
  floatingBubbleContainer: {
    position: 'relative',
  },
  floatingBubbleArrow: {
    position: 'absolute',
    top: -6,
    right: 102,
    width: 12,
    height: 12,
    backgroundColor: Colors.bg.deepCard,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderColor: Colors.brand.primary,
    transform: [{ rotate: '45deg' }],
    zIndex: 10,
  },
  floatingBubbleCard: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: 20,
    borderTopRightRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.brand.primary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: Colors.brand.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    gap: 6,
  },
  floatingBubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  floatingBubbleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  floatingBubbleLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.brand.primary,
  },
  floatingBubbleTitle: {
    color: Colors.brand.primary,
    fontSize: 10.5,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
  },
  floatingBubbleCloseBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBubbleBody: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 17,
    fontFamily: Fonts.regular,
  },
  floatingBubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  floatingBubbleHint: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontFamily: Fonts.semibold,
  },

  // 4. TELEMETRÍA TÁCTICA: HIDRATACIÓN + SMARTWATCH
  telemetryGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  telemetryCard: {
    flex: 1,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 7,
  },
  telemetryCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  telemetryIconContainerWater: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryIconContainerWatch: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryTagWater: {
    backgroundColor: 'rgba(0, 229, 255, 0.16)',
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  telemetryTagWaterText: {
    color: Colors.brand.primary,
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },
  watchStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  watchStatusPillActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
  },
  watchStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.text.muted,
  },
  watchStatusDotActive: {
    backgroundColor: '#10B981',
  },
  watchStatusText: {
    color: Colors.text.secondary,
    fontSize: 10,
    fontFamily: Fonts.bold,
  },
  watchStatusTextActive: {
    color: '#10B981',
  },
  telemetryCardLabel: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
    marginTop: 2,
  },
  telemetryMetricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  telemetryPrimaryValue: {
    color: '#FFFFFF',
    fontSize: 19,
    fontFamily: Fonts.bold,
  },
  telemetrySecondaryValue: {
    color: Colors.text.secondary,
    fontSize: 12,
  },
  telemetryProgressBarTrack: {
    height: 6,
    backgroundColor: Colors.bg.elevated,
    borderRadius: 3,
    overflow: 'hidden',
    marginVertical: 3,
  },
  telemetryProgressBarFillWater: {
    height: '100%',
    backgroundColor: Colors.brand.primary,
    borderRadius: 3,
  },
  telemetryProgressBarFillWatch: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
  telemetryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.bg.card,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
    marginTop: 2,
  },
  telemetryActionBtnText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.semibold,
  },

  // 5. PROTOCOLO DE MISIONES DIARIAS
  questsCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.xl,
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
    borderRadius: 11,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  questsTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: Fonts.bold,
  },
  questProgressBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  questProgressBadgeComplete: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.5)',
  },
  questProgressText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  questProgressTextComplete: {
    color: '#10B981',
  },
  bonusBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  bonusBadgeClaimed: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.5)',
  },
  bonusBadgeText: {
    color: Colors.brand.gold,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  bonusBadgeTextClaimed: {
    color: '#10B981',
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
    gap: 10,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  questItemDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  questCheckButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questCheckButtonDone: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  questCheckInnerRing: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 229, 255, 0.55)',
  },
  questContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  questIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questIconEmoji: {
    fontSize: 18,
  },
  questTexts: {
    flex: 1,
    gap: 4,
  },
  questMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  questTitleText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: Fonts.bold,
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
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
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
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  questRewardPillTextDone: {
    color: '#10B981',
  },
  questPlayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questPlayBtnDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
  },
});
