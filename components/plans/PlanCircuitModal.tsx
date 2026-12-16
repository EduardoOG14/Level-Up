import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  Alert,
  AppState,
  Dimensions,
} from 'react-native';
import { SafeScreen } from '../ui/SafeScreen';
import { SystemToast } from '../ui/SystemToast';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CortexVoice } from '../../services/cortexVoice';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import {
  resolveExerciseGuide,
  adaptCircuitForUser,
  type ExerciseGuide,
} from '../../constants/exercises';
import { ExerciseMedia } from '../ui/ExerciseMedia';
import {
  type TrainingPlan,
  type CircuitExercise,
  getPlanDayCircuit,
} from '../../constants/plans';
import { useProgressStore } from '../../stores/progressStore';
import { useUserStore } from '../../stores/userStore';
import { useShadowArmyStore } from '../../stores/shadowArmyStore';
import { mapMuscleGroupToStat, type HunterStatKey } from '../../services/exerciseRoutineEngine';
import { Haptics } from '../../services/haptics';
import { SoundEffects } from '../../services/soundEffects';
import { RecoveryModal } from '../recovery/RecoveryModal';
import { GymFocusControls } from '../workout/GymFocusControls';
import { ExerciseLogbookCard } from '../workout/ExerciseLogbookCard';
import { RaidClearShareModal } from '../workout/RaidClearShareModal';

const STAT_LABEL_MAP: Record<HunterStatKey, { label: string; color: string }> = {
  strength: { label: 'STR • Fuerza', color: '#EF4444' },
  agility: { label: 'AGI • Agilidad', color: '#00E5FF' },
  vitality: { label: 'VIT • Vitalidad', color: '#10B981' },
  discipline: { label: 'DIS • Disciplina', color: '#8B5CF6' },
  mind: { label: 'PER • Percepción', color: '#F59E0B' },
};

export interface CustomCircuitData {
  title: string;
  subtitle?: string;
  duration: number;
  xpReward: number;
  circuit: CircuitExercise[];
  emoji?: string;
}

export interface PlanCircuitModalProps {
  visible: boolean;
  plan?: TrainingPlan | null;
  dayNumber?: number;
  customCircuit?: CustomCircuitData | null;
  autoStart?: boolean;
  skipInternalCircuitLog?: boolean;
  onClose: () => void;
  onCompleteDay: (dayNumber: number, xpReward: number, primaryStat?: HunterStatKey) => void;
}

type ModalView = 'overview' | 'workout' | 'rest' | 'celebration';

export function PlanCircuitModal({
  visible,
  plan,
  dayNumber = 1,
  customCircuit,
  autoStart = false,
  skipInternalCircuitLog = false,
  onClose,
  onCompleteDay,
}: PlanCircuitModalProps) {
  if (!visible || (!plan && !customCircuit)) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <PlanCircuitContent
        plan={plan}
        dayNumber={dayNumber}
        customCircuit={customCircuit}
        autoStart={autoStart}
        skipInternalCircuitLog={skipInternalCircuitLog}
        onClose={onClose}
        onCompleteDay={onCompleteDay}
      />
      <SystemToast inModal modalActive={visible} />
    </Modal>
  );
}

function PlanCircuitContent({
  plan,
  dayNumber,
  customCircuit,
  autoStart,
  skipInternalCircuitLog,
  onClose,
  onCompleteDay,
}: {
  plan?: TrainingPlan | null;
  dayNumber: number;
  customCircuit?: CustomCircuitData | null;
  autoStart?: boolean;
  skipInternalCircuitLog?: boolean;
  onClose: () => void;
  onCompleteDay: (dayNumber: number, xpReward: number, primaryStat?: HunterStatKey) => void;
}) {
  const insets = useSafeAreaInsets();
  const robotImageHeight = Math.min(200, Math.max(145, Math.round(Dimensions.get('window').height * 0.24)));
  const isCustom = !!customCircuit;
  const daySchedule = !isCustom && plan
    ? plan.daysSchedule.find((d) => d.dayNumber === dayNumber) || plan.daysSchedule[0]
    : null;

  const circuitTitle = isCustom
    ? customCircuit.title
    : `Día ${dayNumber}: ${daySchedule?.title || ''}`;
  const badgeTitle = isCustom
    ? `${customCircuit.emoji || '⚡'} MAZMORRA IA CORTEX`
    : `${plan?.emoji || '⚔️'} ${plan?.title.toUpperCase() || ''}`;
  const planName = isCustom ? 'Mazmorra IA' : plan?.title || 'Plan Táctico';
  const duration = isCustom ? customCircuit.duration : daySchedule?.duration || 25;
  const xpReward = isCustom ? customCircuit.xpReward : daySchedule?.xpReward || 150;

  const { user } = useUserStore();
  const userProfile = useMemo(
    () => ({
      fitnessLevel: user?.fitnessLevel || 'beginner',
      level: user?.level || 1,
      equipment: user?.equipment || ['none'],
      weight: user?.weight,
      height: user?.height,
      kneeFriendly: user?.kneeFriendly,
    }),
    [
      user?.fitnessLevel,
      user?.level,
      user?.equipment,
      user?.weight,
      user?.height,
      user?.kneeFriendly,
    ]
  );

  // Adaptación integral memoizada para evitar recalcular 1,324 reglas en cada segundo de cadencia
  const circuit = useMemo(() => {
    const raw = isCustom
      ? customCircuit?.circuit || []
      : plan
      ? getPlanDayCircuit(plan, dayNumber, userProfile)
      : [];
    return adaptCircuitForUser(raw, userProfile);
  }, [isCustom, customCircuit, plan, dayNumber, userProfile]);
  const isJointProtectionActive =
    user?.kneeFriendly ||
    ((user?.weight || 0) >= 90) ||
    (user?.weight && user?.height ? (user.weight / Math.pow(user.height / 100, 2) >= 27.5) : false);
  const hasAdaptedJointSafeExercises = circuit.some((c: any) => c.adaptedForJointSafety);

  const equippedShadow = useShadowArmyStore((s) => s.getEquippedShadow());
  const recoveryMult = useShadowArmyStore((s) => s.getActiveBuffMultiplier('recovery'));
  const restBuffPct = recoveryMult > 1 ? Math.round((recoveryMult - 1) * 100) : 0;

  const primaryCircuitStat: HunterStatKey = useMemo(() => {
    const allMuscles = circuit.flatMap((c) => c.muscles || []);
    return mapMuscleGroupToStat(allMuscles, circuitTitle);
  }, [circuit, circuitTitle]);

  // Estados de navegación
  const [view, setView] = useState<ModalView>(autoStart && circuit.length > 0 ? 'workout' : 'overview');
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [completedExercises, setCompletedExercises] = useState<number[]>([]);

  // Estado del ejercicio activo (memorizado para evitar re-creación continua de objetos)
  const activeExercise: CircuitExercise | undefined = circuit[currentExerciseIndex] || circuit[0];
  const guide: ExerciseGuide = useMemo(() => {
    return resolveExerciseGuide(activeExercise?.id || activeExercise?.name || 'pushups');
  }, [activeExercise?.id, activeExercise?.name]);

  // Entrenador de cadencia y briefing
  const [isCadenceActive, setIsCadenceActive] = useState(false);
  const [isBriefing, setIsBriefing] = useState(false);
  const [activeBriefingStep, setActiveBriefingStep] = useState<number | null>(null);
  const circuitTourActiveRef = useRef(false);
  const [cadencePhase, setCadencePhase] = useState<'down' | 'hold' | 'up'>('down');
  const [secondsLeft, setSecondsLeft] = useState<number>(guide.cadence.down);
  const [currentReps, setCurrentReps] = useState(0);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);

  // Referencias mutables para el motor de cadencia continuo libre de bloqueos
  const circuitPhaseRef = useRef<'down' | 'hold' | 'up'>('down');
  const circuitSecondsRef = useRef<number>(guide.cadence.down);
  const circuitRepsRef = useRef<number>(0);

  // Cuenta atrás táctica de 3 segundos previa al inicio del ejercicio
  const [preCountdown, setPreCountdown] = useState<number | null>(null);
  const preCountdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownScaleAnim = useRef(new Animated.Value(1)).current;

  const [restSecondsLeft, setRestSecondsLeft] = useState(20);
  const [showRecovery, setShowRecovery] = useState(false);
  const [isGymFocusActive, setIsGymFocusActive] = useState(false);
  const [showRaidShareModal, setShowRaidShareModal] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);

  const restEndTimestampRef = useRef<number>(0);
  const isCompletingStationRef = useRef(false);
  const hasClaimedRef = useRef(false);
  const tourTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guideRef = useRef<ExerciseGuide>(guide);
  guideRef.current = guide;

  const scanAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  // Sincronización con AppState: pausa cadencia/voz al salir de la app y recalcula descanso por reloj real
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        setIsCadenceActive(false);
        CortexVoice.stop();
      } else if (view === 'rest' && restEndTimestampRef.current > 0) {
        const remaining = Math.max(0, Math.ceil((restEndTimestampRef.current - Date.now()) / 1000));
        setRestSecondsLeft(remaining);
      }
    });
    return () => sub.remove();
  }, [view]);

  // Síntesis de voz natural humana CORTEX
  const speakRobot = (text: string, onDone?: () => void) => {
    if (!isVoiceEnabled) {
      if (onDone) onDone();
      return;
    }
    CortexVoice.speak(text, {
      onDone,
      onError: onDone,
    });
  };

  // Detener voz y temporizadores al desmontar
  useEffect(() => {
    return () => {
      if (preCountdownTimerRef.current) {
        clearInterval(preCountdownTimerRef.current);
        preCountdownTimerRef.current = null;
      }
      if (tourTimeoutRef.current) {
        clearTimeout(tourTimeoutRef.current);
        tourTimeoutRef.current = null;
      }
      circuitTourActiveRef.current = false;
      CortexVoice.stop();
    };
  }, []);

  // Animación del escáner láser holográfico
  useEffect(() => {
    const scanner = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 3500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 3500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    scanner.start();
    pulse.start();
    return () => {
      scanner.stop();
      pulse.stop();
    };
  }, []);

  // Iniciar el ejercicio directo al 3-2-1 rápido (briefing opcional bajo demanda)
  const startExercise = (index: number, withBriefing = false) => {
    circuitTourActiveRef.current = false;
    isCompletingStationRef.current = false;
    if (tourTimeoutRef.current) {
      clearTimeout(tourTimeoutRef.current);
      tourTimeoutRef.current = null;
    }
    CortexVoice.stop();
    setCurrentExerciseIndex(index);
    setCurrentReps(0);
    circuitRepsRef.current = 0;
    circuitPhaseRef.current = 'down';
    setCadencePhase('down');

    const targetEx = circuit[index] || circuit[0];
    if (!targetEx) return;
    const targetGuide = resolveExerciseGuide(targetEx.id || targetEx.name);
    circuitSecondsRef.current = targetGuide.cadence.down;
    setSecondsLeft(targetGuide.cadence.down);

    setView('workout');
    setIsCadenceActive(false);

    if (!withBriefing) {
      startPreExerciseCountdown();
      return;
    }

    setIsBriefing(true);
    setActiveBriefingStep(0);

    const steps = targetGuide.steps && targetGuide.steps.length > 0 ? targetGuide.steps : ['Mantén la postura firme y alineada'];

    if (!isVoiceEnabled) return;

    circuitTourActiveRef.current = true;
    const playStep = (stepIdx: number) => {
      if (!circuitTourActiveRef.current) return;
      if (stepIdx >= steps.length) {
        setActiveBriefingStep(null);
        circuitTourActiveRef.current = false;
        speakRobot('¡Técnica explicada! Prepárate para iniciar.', () => {
          startPreExerciseCountdown();
        });
        return;
      }

      setActiveBriefingStep(stepIdx);
      const textToSpeak = `Paso ${stepIdx + 1}: ${steps[stepIdx]}`;
      speakRobot(textToSpeak, () => {
        if (!circuitTourActiveRef.current) return;
        if (tourTimeoutRef.current) clearTimeout(tourTimeoutRef.current);
        tourTimeoutRef.current = setTimeout(() => {
          tourTimeoutRef.current = null;
          if (!circuitTourActiveRef.current) return;
          playStep(stepIdx + 1);
        }, 700);
      });
    };

    playStep(0);
  };

  // Inicia la cuenta atrás de 3 segundos con señales audiovisuales y hápticas
  const startPreExerciseCountdown = () => {
    circuitTourActiveRef.current = false;
    if (preCountdownTimerRef.current) {
      clearInterval(preCountdownTimerRef.current);
      preCountdownTimerRef.current = null;
    }
    CortexVoice.stop();
    setIsBriefing(false);
    setActiveBriefingStep(null);
    setIsCadenceActive(false);

    setPreCountdown(3);

    // Animación elástica para el número 3
    countdownScaleAnim.setValue(1.4);
    Animated.spring(countdownScaleAnim, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();

    Haptics.medium();
    SoundEffects.playTick();
    if (isVoiceEnabled) {
      speakRobot('Tres');
    }

    let currentCount = 3;
    preCountdownTimerRef.current = setInterval(() => {
      currentCount -= 1;
      if (currentCount > 0) {
        setPreCountdown(currentCount);

        countdownScaleAnim.setValue(1.4);
        Animated.spring(countdownScaleAnim, {
          toValue: 1,
          friction: 5,
          useNativeDriver: true,
        }).start();

        if (currentCount === 2) {
          Haptics.medium();
          SoundEffects.playTick();
          if (isVoiceEnabled) speakRobot('Dos');
        } else if (currentCount === 1) {
          Haptics.heavy();
          SoundEffects.playTick();
          if (isVoiceEnabled) speakRobot('Uno');
        }
      } else {
        // Cuenta atrás terminada -> Iniciar ejercicio
        if (preCountdownTimerRef.current) {
          clearInterval(preCountdownTimerRef.current);
          preCountdownTimerRef.current = null;
        }
        setPreCountdown(null);
        executeStartExerciseCadence();
      }
    }, 1000);
  };

  // Inicia efectivamente el protocolo de cadencia tras la cuenta atrás
  const executeStartExerciseCadence = () => {
    if (preCountdownTimerRef.current) {
      clearInterval(preCountdownTimerRef.current);
      preCountdownTimerRef.current = null;
    }
    setPreCountdown(null);
    setIsBriefing(false);
    setActiveBriefingStep(null);
    circuitPhaseRef.current = 'down';
    circuitSecondsRef.current = guide.cadence.down;
    circuitRepsRef.current = 0;
    setCadencePhase('down');
    setSecondsLeft(guide.cadence.down);
    setCurrentReps(0);
    setIsCadenceActive(true);
    Haptics.triumph();
    SoundEffects.playChime();
    if (isVoiceEnabled) {
      speakRobot('¡Iniciamos el ritmo! Sigue la cadencia.');
    }
  };

  const skipBriefingAndStart = () => {
    startPreExerciseCountdown();
  };

  const handleSpeakCircuitStep = (stepIndex: number) => {
    circuitTourActiveRef.current = false;
    setActiveBriefingStep(stepIndex);
    CortexVoice.stop();
    const steps = guide.steps && guide.steps.length > 0 ? guide.steps : ['Mantén la postura'];
    if (steps[stepIndex]) {
      speakRobot(`Paso ${stepIndex + 1}: ${steps[stepIndex]}`, () => {
        setActiveBriefingStep(null);
      });
    }
  };

  const toggleCircuitCadencePause = () => {
    if (isCadenceActive) {
      setIsCadenceActive(false);
      CortexVoice.stop();
      speakRobot('Ritmo pausado.');
    } else {
      setIsCadenceActive(true);
      speakRobot('Reanudando ritmo.');
    }
  };

  // Locución clara y espaciada al completar cada repetición
  const announceCircuitRep = (rep: number, target: number) => {
    if (rep === 1) {
      speakRobot('Repetición 1');
    } else if (rep === Math.floor(target / 2)) {
      speakRobot(`${rep}. Mitad del objetivo.`);
    } else if (rep === target - 2) {
      speakRobot(`${rep}. ¡Dos más!`);
    } else if (rep === target - 1) {
      speakRobot('¡Última repetición!');
    } else {
      speakRobot(`${rep}`);
    }
  };

  // Motor de Cadencia (segundo a segundo) - Continuo y libre de bloqueos
  useEffect(() => {
    if (view !== 'workout' || !isCadenceActive) return;

    if (circuitSecondsRef.current <= 0) {
      circuitSecondsRef.current = guide.cadence.down;
      setSecondsLeft(guide.cadence.down);
    }

    const interval = setInterval(() => {
      circuitSecondsRef.current -= 1;

      if (circuitSecondsRef.current <= 0) {
        if (circuitPhaseRef.current === 'down') {
          circuitPhaseRef.current = 'hold';
          circuitSecondsRef.current = guide.cadence.hold;
          setCadencePhase('hold');
          setSecondsLeft(guide.cadence.hold);
          Haptics.medium();
        } else if (circuitPhaseRef.current === 'hold') {
          circuitPhaseRef.current = 'up';
          circuitSecondsRef.current = guide.cadence.up;
          setCadencePhase('up');
          setSecondsLeft(guide.cadence.up);
          Haptics.medium();
        } else {
          // Fase 'up' completada -> repetición terminada
          const nextRep = circuitRepsRef.current + 1;
          circuitRepsRef.current = nextRep;
          setCurrentReps(nextRep);
          Haptics.heavy();

          if (nextRep >= (activeExercise?.targetCount ?? 10)) {
            setIsCadenceActive(false);
            circuitPhaseRef.current = 'down';
            circuitSecondsRef.current = guide.cadence.down;
            handleExerciseCompleted(true);
          } else {
            circuitPhaseRef.current = 'down';
            circuitSecondsRef.current = guide.cadence.down;
            setCadencePhase('down');
            setSecondsLeft(guide.cadence.down);
            announceCircuitRep(nextRep, activeExercise?.targetCount ?? 10);
          }
        }
      } else {
        setSecondsLeft(circuitSecondsRef.current);
        Haptics.light();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [view, isCadenceActive, activeExercise?.targetCount, guide.cadence]);

  // Al completar un ejercicio -> iniciar pausa de descanso basada en reloj real
  const handleExerciseCompleted = (skipZeroPrompt = false) => {
    if (isCompletingStationRef.current) return;
    if (!skipZeroPrompt && view === 'workout' && circuitRepsRef.current === 0 && activeExercise) {
      Alert.alert(
        '¿Completar estación con 0 reps?',
        `Aún no registras repeticiones en "${activeExercise.name}". ¿Deseas avanzar de todas formas?`,
        [
          { text: 'Seguir entrenando', style: 'cancel' },
          {
            text: 'Sí, completar estación',
            onPress: () => handleExerciseCompleted(true),
          },
        ]
      );
      return;
    }

    isCompletingStationRef.current = true;
    CortexVoice.stop();
    setIsCadenceActive(false);
    setIsBriefing(false);

    const newCompleted = Array.from(new Set([...completedExercises, currentExerciseIndex]));
    setCompletedExercises(newCompleted);

    const isLastExercise = currentExerciseIndex >= circuit.length - 1;

    if (isLastExercise) {
      Haptics.triumph();
      SoundEffects.playLevelUp();
      setView('celebration');
      speakRobot(
        `¡Circuito Conquistado! Has superado los ${circuit.length} ejercicios con éxito absoluto. Sumas ${xpReward} puntos de experiencia.`
      );
    } else {
      Haptics.success();
      SoundEffects.playChime();
      const baseRest = activeExercise?.restTimeSeconds || 20;
      const adaptedRest = Math.max(10, Math.round(baseRest / (recoveryMult || 1)));
      restEndTimestampRef.current = Date.now() + adaptedRest * 1000;
      setRestSecondsLeft(adaptedRest);
      setView('rest');
      speakRobot(`¡Ejercicio completado! Tómate ${adaptedRest} segundos de descanso antes del siguiente.`);
    }
  };

  // Temporizador de descanso basado en reloj real (sin side effects en setState updater)
  useEffect(() => {
    if (view !== 'rest') return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((restEndTimestampRef.current - Date.now()) / 1000));
      setRestSecondsLeft((prev) => {
        if (remaining !== prev) {
          if (remaining === 10) {
            speakRobot('10 segundos de descanso restantes. Prepárate.');
          } else if (remaining === 3) {
            speakRobot('3... 2... 1...');
          }
          if (remaining > 0 && remaining <= 3) {
            Haptics.medium();
            SoundEffects.playTick();
          }
        }
        return remaining;
      });
    }, 500);

    return () => clearInterval(interval);
  }, [view, currentExerciseIndex]);

  useEffect(() => {
    if (view === 'rest' && restSecondsLeft <= 0) {
      advanceToNextExercise();
    }
  }, [view, restSecondsLeft]);

  // Avanzar al siguiente ejercicio tras el descanso
  const advanceToNextExercise = () => {
    restEndTimestampRef.current = 0;
    CortexVoice.stop();
    const nextIndex = currentExerciseIndex + 1;
    if (nextIndex < circuit.length) {
      startExercise(nextIndex);
    } else {
      setView('celebration');
    }
  };

  // Auto-iniciar ejercicio 1 directo sin paso extra si autoStart es true
  useEffect(() => {
    if (autoStart && circuit.length > 0) {
      startExercise(0, false);
    }
  }, []);

  // Reclamar recompensa con lock síncrono anti doble-tap y sin registro duplicado
  const handleClaimAndClose = () => {
    if (hasClaimedRef.current) return;
    hasClaimedRef.current = true;
    setIsClaiming(true);
    CortexVoice.stop();
    Haptics.triumph();
    const currentUser = useUserStore.getState().user;
    if (currentUser && isCustom && !skipInternalCircuitLog) {
      useProgressStore.getState().logCircuit(circuitTitle, 'dungeon', xpReward, currentUser.uid);
    }
    onCompleteDay(dayNumber, xpReward, primaryCircuitStat);
    onClose();
  };

  if (circuit.length === 0 || !activeExercise) {
    return (
      <SafeScreen style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <View style={[styles.viewContainer, { justifyContent: 'center', alignItems: 'center', gap: 16 }]}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.brand.primary} />
          <Text style={styles.victoryTitle}>Circuito sin estaciones</Text>
          <Text style={styles.victorySubtitle}>
            No hay ejercicios disponibles con tu configuración actual de equipamiento o protección.
          </Text>
          <TouchableOpacity style={styles.claimVictoryBtn} onPress={onClose}>
            <Text style={styles.claimVictoryBtnText}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
      {/* ================= VISTA 1: OVERVIEW DEL CIRCUITO ================= */}
      {view === 'overview' && (
        <View style={styles.viewContainer}>
          {/* Header Superior */}
          <View style={styles.headerRow}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => {
                CortexVoice.stop();
                onClose();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={22} color={Colors.text.primary} />
            </TouchableOpacity>

            <View style={{ flex: 1, paddingHorizontal: 8 }}>
              <Text style={styles.planBadge}>{badgeTitle}</Text>
              <Text style={styles.dayTitle} numberOfLines={1}>
                {circuitTitle}
              </Text>
            </View>

            <View style={styles.xpBadge}>
              <Ionicons name="sparkles" size={13} color={Colors.brand.accent} />
              <Text style={styles.xpBadgeText}>+{xpReward} XP</Text>
            </View>
          </View>

          {/* Resumen del Circuito */}
          <View style={styles.circuitSummaryCard}>
            <View style={styles.summaryItem}>
              <Ionicons name="flash-outline" size={18} color={Colors.brand.accent} />
              <Text style={styles.summaryValue}>{circuit.length} Ejercicios</Text>
              <Text style={styles.summaryLabel}>Circuito Táctico</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Ionicons name="time-outline" size={18} color="#10B981" />
              <Text style={styles.summaryValue}>{duration} min</Text>
              <Text style={styles.summaryLabel}>Tiempo Estimado</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Ionicons name="pause-circle-outline" size={18} color="#F59E0B" />
              <Text style={styles.summaryValue}>{activeExercise?.restTimeSeconds || 20} seg</Text>
              <Text style={styles.summaryLabel}>Descanso entre c/u</Text>
            </View>
          </View>

          {/* Badges de Calibración Táctica */}
          <View style={styles.calibrationTagsRow}>
            <View style={styles.calibTagCyan}>
              <Text style={styles.calibTagCyanText}>
                {user?.fitnessLevel === 'beginner'
                  ? '🔰 PRINCIPIANTE (ASISTIDO)'
                  : user?.fitnessLevel === 'advanced'
                  ? '👑 AVANZADO'
                  : '⚡ INTERMEDIO'}
              </Text>
            </View>
            <View style={styles.calibTagPurple}>
              <Text style={styles.calibTagPurpleText}>
                {user?.equipment?.includes('gym')
                  ? '🏟️ GIMNASIO COMPLETO'
                  : user?.equipment?.includes('dumbbells') || user?.equipment?.includes('barbell')
                  ? '🏋️ MANCUERNAS / BARRA'
                  : '🏠 PESO CORPORAL'}
              </Text>
            </View>
            <View style={styles.calibTagGreen}>
              <Text style={styles.calibTagGreenText}>
                NIVEL {user?.level || 1} • {activeExercise?.sets || 3} SERIES
              </Text>
            </View>
            {isJointProtectionActive && (
              <View style={[styles.calibTagCyan, { borderColor: '#10B981', backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <Text style={[styles.calibTagCyanText, { color: '#10B981' }]}>
                  🛡️ BAJO IMPACTO
                </Text>
              </View>
            )}
          </View>

          {/* Banner de Protección Articular */}
          {(isJointProtectionActive || hasAdaptedJointSafeExercises) && (
            <View style={styles.jointAlertCard}>
              <Ionicons name="shield-checkmark" size={16} color={Colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.jointAlertTitle}>🛡️ Protocolo Articular Activo</Text>
                <Text style={styles.jointAlertSub}>
                  Ejercicios adaptados a bajo impacto. Cero estrés patelar en rodillas y meniscos.
                </Text>
              </View>
            </View>
          )}

          {/* Lista de Ejercicios del Circuito */}
          <Text style={styles.sectionHeader}>ESTACIONES DEL CIRCUITO</Text>

          <ScrollView style={styles.circuitList} showsVerticalScrollIndicator={false}>
            {circuit.map((ex, idx) => {
              const isDone = completedExercises.includes(idx);
              const isNext = !isDone && (idx === 0 || completedExercises.includes(idx - 1));
              const exGuide = resolveExerciseGuide(ex.id || ex.imageKey);

              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.circuitItemCard,
                    isDone && styles.circuitItemCardDone,
                    isNext && styles.circuitItemCardNext,
                  ]}
                  onPress={() => startExercise(idx)}
                  activeOpacity={0.8}
                >
                  {/* Badge de Número */}
                  <View
                    style={[
                      styles.circuitIndexBadge,
                      isDone && styles.circuitIndexBadgeDone,
                      isNext && styles.circuitIndexBadgeNext,
                    ]}
                  >
                    {isDone ? (
                      <Ionicons name="checkmark" size={14} color={Colors.text.inverse} />
                    ) : (
                      <Text
                        style={[
                          styles.circuitIndexText,
                          isNext && styles.circuitIndexTextNext,
                        ]}
                      >
                        {idx + 1}
                      </Text>
                    )}
                  </View>

                  {/* Miniatura Biomecánica del Ejercicio */}
                  <ExerciseMedia
                    gifUrl={exGuide.cdnGifUrl}
                    rawGifUrl={exGuide.rawGifUrl}
                    thumbnailUrl={exGuide.thumbnailUrl}
                    style={styles.circuitThumb}
                    resizeMode="cover"
                  />

                  {/* Datos del Ejercicio */}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={[
                        styles.circuitExName,
                        isDone && styles.circuitExNameDone,
                      ]}
                      numberOfLines={1}
                    >
                      {ex.name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.circuitExReps}>{ex.repsLabel} • Descanso: {ex.restTimeSeconds || 20}s</Text>
                      {(ex as any).adaptedForJointSafety && (
                        <View style={styles.kneePill}>
                          <Text style={styles.kneePillText}>🛡️ Seguro</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.circuitExMuscles}>
                      {ex.muscles.join(' • ')}
                    </Text>
                  </View>

                  {/* Estado / Acción */}
                  <View style={styles.circuitExAction}>
                    {isDone ? (
                      <Text style={styles.doneText}>✓ Listo</Text>
                    ) : (
                      <Ionicons
                        name={isNext ? 'play-circle' : 'chevron-forward'}
                        size={22}
                        color={isNext ? Colors.brand.accent : Colors.text.muted}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Botón Principal de Inicio de Circuito */}
          <View style={styles.footerAction}>
            <TouchableOpacity
              style={styles.mainStartBtn}
              onPress={() => {
                // Iniciar en el primer ejercicio pendiente
                const firstPending = circuit.findIndex((_, idx) => !completedExercises.includes(idx));
                startExercise(firstPending !== -1 ? firstPending : 0);
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="play" size={20} color={Colors.text.inverse} />
              <Text style={styles.mainStartBtnText}>
                {completedExercises.length === 0
                  ? 'INICIAR CIRCUITO'
                  : `CONTINUAR CIRCUITO (${completedExercises.length}/${circuit.length})`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ================= VISTA 2: EJERCICIO ACTIVO EN CIRCUITO ================= */}
      {view === 'workout' && (
        <View style={styles.viewContainer}>
          {/* Barra Superior con Progreso del Circuito */}
          <View style={styles.workoutHeaderRow}>
              <TouchableOpacity
              style={styles.smallBackBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                if (preCountdownTimerRef.current) {
                  clearInterval(preCountdownTimerRef.current);
                  preCountdownTimerRef.current = null;
                }
                setPreCountdown(null);
                CortexVoice.stop();
                setIsCadenceActive(false);
                setIsBriefing(false);
                setView('overview');
              }}
            >
              <Ionicons name="arrow-back" size={20} color={Colors.text.primary} />
            </TouchableOpacity>

            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.stationCounterText}>
                ESTACIÓN {currentExerciseIndex + 1} DE {circuit.length}
              </Text>
              <Text style={styles.workoutExTitle} numberOfLines={1}>
                {activeExercise.name}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.techniqueToggleBtn, isBriefing && styles.techniqueToggleBtnActive]}
              onPress={() => {
                Haptics.light();
                if (isBriefing) {
                  if (circuitRepsRef.current > 0) {
                    setIsBriefing(false);
                    setIsCadenceActive(true);
                  } else {
                    skipBriefingAndStart();
                  }
                } else {
                  setIsCadenceActive(false);
                  if (preCountdownTimerRef.current) {
                    clearInterval(preCountdownTimerRef.current);
                    preCountdownTimerRef.current = null;
                  }
                  setPreCountdown(null);
                  setIsBriefing(true);
                }
              }}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              activeOpacity={0.75}
            >
              <Ionicons
                name={isBriefing ? 'play' : 'book-outline'}
                size={14}
                color={isBriefing ? Colors.text.inverse : Colors.brand.primary}
              />
              <Text style={[styles.techniqueToggleText, isBriefing && styles.techniqueToggleTextActive]}>
                {isBriefing ? 'Ritmo' : 'Técnica'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.voiceToggleBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                if (isVoiceEnabled) {
                  CortexVoice.stop();
                  setIsVoiceEnabled(false);
                } else {
                  setIsVoiceEnabled(true);
                  speakRobot('Voz activada.');
                }
              }}
            >
              <Ionicons
                name={isVoiceEnabled ? 'volume-high' : 'volume-mute'}
                size={18}
                color={isVoiceEnabled ? Colors.brand.accent : Colors.text.muted}
              />
            </TouchableOpacity>
          </View>

          {/* Barra de progreso de estaciones */}
          <View style={styles.circuitProgressBarTrack}>
            <View
              style={[
                styles.circuitProgressBarFill,
                {
                  width: `${((currentExerciseIndex + 1) / circuit.length) * 100}%`,
                },
              ]}
            />
          </View>

          {/* Controles de Música y Modo Gym Focus */}
          <GymFocusControls
            isFocusModeActive={isGymFocusActive}
            onToggleFocusMode={(active) => {
              setIsGymFocusActive(active);
              if (active) {
                // Silenciar o atenuar voz de IA para no colisionar con Spotify
                setIsVoiceEnabled(false);
                CortexVoice.stop();
              }
            }}
          />

          {isBriefing ? (
            <ScrollView contentContainerStyle={styles.workoutScrollContent} showsVerticalScrollIndicator={false}>
              {/* Video / GIF Biomecánico del Ejercicio */}
              <View style={styles.robotImageWrapper}>
                <ExerciseMedia
                  gifUrl={guide.cdnGifUrl}
                  rawGifUrl={guide.rawGifUrl}
                  thumbnailUrl={guide.thumbnailUrl}
                  style={styles.robotImage}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.briefingContainer}>
                <View style={styles.briefingNoticeCard}>
                  <View style={styles.briefingTop}>
                    <Ionicons name="sparkles" size={18} color={Colors.brand.accent} />
                    <Text style={styles.briefingNoticeTitle}>
                      Guía Técnica CORTEX ({guide.steps.length} pasos)
                    </Text>
                  </View>
                  <Text style={styles.briefingNoticeSub}>
                    Toca cualquier paso para escucharlo o pulsa Iniciar Ritmo cuando estés listo.
                  </Text>
                </View>

                <View style={styles.circuitBriefingStepsList}>
                  {guide.steps.map((step, idx) => {
                    const isStepActive = activeBriefingStep === idx;
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.circuitBriefingStepItem,
                          isStepActive && styles.circuitBriefingStepItemActive,
                        ]}
                        onPress={() => handleSpeakCircuitStep(idx)}
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.circuitBriefingStepBadge,
                            isStepActive && styles.circuitBriefingStepBadgeActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.circuitBriefingStepNum,
                              isStepActive && styles.circuitBriefingStepNumActive,
                            ]}
                          >
                            {idx + 1}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.circuitBriefingStepText,
                            isStepActive && styles.circuitBriefingStepTextActive,
                          ]}
                        >
                          {step}
                        </Text>
                        <Ionicons
                          name={isStepActive ? 'volume-high' : 'volume-medium-outline'}
                          size={15}
                          color={isStepActive ? Colors.brand.primary : Colors.text.muted}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </ScrollView>
          ) : (
            /* Pantalla Activa Fija Sin Scroll (Zero-Friction) */
            <View style={styles.workoutFixedStage}>
              <View style={[styles.robotImageWrapper, { height: robotImageHeight }]}>
                <ExerciseMedia
                  gifUrl={guide.cdnGifUrl}
                  rawGifUrl={guide.rawGifUrl}
                  thumbnailUrl={guide.thumbnailUrl}
                  style={styles.robotImage}
                  resizeMode="contain"
                />

                {/* Escáner Láser Animado */}
                <Animated.View
                  style={[
                    styles.laserScannerLine,
                    {
                      transform: [
                        {
                          translateY: scanAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, robotImageHeight],
                          }),
                        },
                      ],
                    },
                  ]}
                />

                {/* HUD Superior */}
                <View style={styles.hologramHeaderOverlay}>
                  <View style={styles.hologramLivePill}>
                    <Animated.View style={[styles.hologramLiveDot, { opacity: pulseAnim }]} />
                    <Text style={styles.hologramLiveText}>ANDROIDE BIOMECÁNICO</Text>
                  </View>
                  <Text style={styles.hologramAngleText}>
                    CADENCIA: {guide.cadence.down}-{guide.cadence.hold}-{guide.cadence.up}s
                  </Text>
                </View>

                {/* HUD Inferior con Métricas */}
                <View style={styles.hologramMetricsRow}>
                  {guide.jointMetrics.slice(0, 2).map((m, i) => (
                    <View key={i} style={styles.jointMetricItem}>
                      <Text style={styles.jointMetricLabel}>{m.label}</Text>
                      <Text style={styles.jointMetricTarget}>{m.target}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {preCountdown !== null ? (
                /* Panel de Cuenta Atrás Táctica de 3 Segundos */
                <View style={styles.countdownContainer}>
                  <View style={styles.countdownHeaderRow}>
                    <View style={styles.countdownSystemBadge}>
                      <Animated.View style={[styles.statusDot, { opacity: pulseAnim }]} />
                      <Text style={styles.countdownSystemText}>PREPARACIÓN</Text>
                    </View>
                    <Text style={styles.countdownCadenceHint}>
                      META: {activeExercise.targetCount} REPS
                    </Text>
                  </View>

                  <View style={styles.countdownCircleWrapper}>
                    <View
                      style={[
                        styles.countdownOuterRing,
                        preCountdown === 3 && styles.countdownRingCyan,
                        preCountdown === 2 && styles.countdownRingViolet,
                        preCountdown === 1 && styles.countdownRingEmerald,
                      ]}
                    >
                      <Animated.Text
                        style={[
                          styles.countdownBigNumber,
                          {
                            transform: [{ scale: countdownScaleAnim }],
                            color:
                              preCountdown === 3
                                ? Colors.brand.primary
                                : preCountdown === 2
                                ? Colors.brand.secondary
                                : '#10B981',
                          },
                        ]}
                      >
                        {preCountdown}
                      </Animated.Text>
                    </View>
                  </View>

                  <Text style={styles.countdownPostureAdvice}>
                    {preCountdown === 3
                      ? 'COLÓCATE EN POSICIÓN'
                      : preCountdown === 2
                      ? 'AJUSTA TU POSTURA'
                      : '¡LISTO! INICIAMOS'}
                  </Text>
                </View>
              ) : (
                /* Panel del Entrenador de Cadencia */
                <View style={styles.cadenceCoachBox}>
                  <View style={styles.cadencePhaseRow}>
                    <View
                      style={[
                        styles.phasePill,
                        cadencePhase === 'down' && styles.phasePillActiveDown,
                      ]}
                    >
                      <Text style={styles.phasePillName}>BAJADA</Text>
                      <Text style={styles.phasePillSecs}>{guide.cadence.down}s</Text>
                    </View>
                    <View
                      style={[
                        styles.phasePill,
                        cadencePhase === 'hold' && styles.phasePillActiveHold,
                      ]}
                    >
                      <Text style={styles.phasePillName}>SOSTÉN</Text>
                      <Text style={styles.phasePillSecs}>{guide.cadence.hold}s</Text>
                    </View>
                    <View
                      style={[
                        styles.phasePill,
                        cadencePhase === 'up' && styles.phasePillActiveUp,
                      ]}
                    >
                      <Text style={styles.phasePillName}>SUBIDA</Text>
                      <Text style={styles.phasePillSecs}>{guide.cadence.up}s</Text>
                    </View>
                  </View>

                  <View style={styles.cadenceCountdownRow}>
                    <View style={styles.cadenceCountdownCircle}>
                      <Text style={styles.cadenceSecondsNumber}>{secondsLeft}</Text>
                      <Text style={styles.cadencePhaseLabel}>
                        {cadencePhase === 'down'
                          ? 'DESCENSO'
                          : cadencePhase === 'hold'
                          ? 'ISOMETRÍA'
                          : 'SUBIDA'}
                      </Text>
                    </View>

                    <View style={styles.repsCounterCard}>
                      <Text style={styles.repsDoneLabel}>REPETICIONES</Text>
                      <Text style={styles.repsCountText}>
                        <Text style={{ color: Colors.brand.accent }}>{currentReps}</Text> /{' '}
                        {activeExercise.targetCount}
                      </Text>
                      <Text style={styles.repsTargetSub}>
                        {activeExercise.repsLabel}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Botones de Acción en Zona del Pulgar */}
          <View style={styles.workoutFooterActions}>
            {isBriefing ? (
              <TouchableOpacity
                style={styles.mainStartWorkoutBtn}
                onPress={() => {
                  if (circuitRepsRef.current > 0) {
                    setIsBriefing(false);
                    setIsCadenceActive(true);
                  } else {
                    skipBriefingAndStart();
                  }
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="flash" size={18} color={Colors.text.inverse} />
                <Text style={styles.mainStartWorkoutBtnText}>
                  {circuitRepsRef.current > 0 ? 'Continuar Serie' : 'Iniciar Repeticiones'}
                </Text>
              </TouchableOpacity>
            ) : preCountdown !== null ? (
              <TouchableOpacity
                style={[styles.mainStartWorkoutBtn, { backgroundColor: Colors.brand.primary }]}
                onPress={executeStartExerciseCadence}
                activeOpacity={0.8}
              >
                <Ionicons name="play-forward" size={18} color={Colors.text.inverse} />
                <Text style={styles.mainStartWorkoutBtnText}>
                  Saltar Espera • Empezar Ya
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.thumbZoneControlsCol}>
                <View style={styles.secondaryControlsRow}>
                  <TouchableOpacity
                    style={styles.pauseResumeBtn}
                    onPress={toggleCircuitCadencePause}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={isCadenceActive ? 'pause' : 'play'}
                      size={16}
                      color={Colors.text.primary}
                    />
                    <Text style={styles.pauseResumeText}>
                      {isCadenceActive ? 'Pausar' : 'Reanudar'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.nextRepManualBtn}
                    onPress={() => {
                      const nextRep = circuitRepsRef.current + 1;
                      circuitRepsRef.current = nextRep;
                      setCurrentReps(nextRep);
                      circuitPhaseRef.current = 'down';
                      circuitSecondsRef.current = guide.cadence.down;
                      setCadencePhase('down');
                      setSecondsLeft(guide.cadence.down);

                      if (nextRep >= activeExercise.targetCount) {
                        handleExerciseCompleted(true);
                      } else {
                        announceCircuitRep(nextRep, activeExercise.targetCount);
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.nextRepManualText}>+1 Rep</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.finishExerciseBtn}
                  onPress={() => handleExerciseCompleted(false)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="checkmark-circle" size={20} color={Colors.text.inverse} />
                  <Text style={styles.finishExerciseText}>COMPLETAR ESTACIÓN</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}

      {/* ================= VISTA 3: PAUSA DE RECUPERACIÓN + LOGBOOK ================= */}
      {view === 'rest' && (
        <View style={styles.viewContainer}>
          <ScrollView contentContainerStyle={styles.restScrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.restHeaderSection}>
              <View style={styles.restBadge}>
                <Ionicons name="shield-checkmark" size={16} color="#10B981" />
                <Text style={styles.restBadgeText}>ESTACIÓN SUPERADA</Text>
              </View>
              <Text style={styles.restTitle}>Recuperación Táctica</Text>
              {restBuffPct > 0 && equippedShadow && (
                <View style={styles.shadowBuffRestPill}>
                  <Text style={styles.shadowBuffRestText}>
                    {equippedShadow.emoji} Sombra {equippedShadow.name}: -{restBuffPct}% descanso
                  </Text>
                </View>
              )}
            </View>

            {/* Círculo de Descanso */}
            <View style={styles.restTimerCircle}>
              <Text style={styles.restSecondsNumber}>{restSecondsLeft}</Text>
              <Text style={styles.restSecondsLabel}>SEGUNDOS</Text>
            </View>

            {/* Logbook Táctico durante el descanso para no saturar pantalla activa */}
            <View style={{ width: '100%' }}>
              <ExerciseLogbookCard
                exerciseId={activeExercise.id || activeExercise.name}
                exerciseName={activeExercise.name}
                currentSet={currentExerciseIndex + 1}
                totalSets={circuit.length}
                uid={user?.uid || 'guest'}
                targetRepsLabel={activeExercise.repsLabel}
              />
            </View>

            {/* Consejo Táctico CORTEX */}
            <View style={[styles.cortexTipCard, { width: '100%' }]}>
              <Ionicons name="hardware-chip-outline" size={16} color={Colors.brand.accent} />
              <Text style={styles.cortexTipText}>{guide.cortexAdvice}</Text>
            </View>

            {/* Vista Previa del Próximo Ejercicio */}
            {currentExerciseIndex + 1 < circuit.length && (
              <View style={styles.nextExercisePreviewCard}>
                <Text style={styles.nextExerciseBadge}>SIGUIENTE ESTACIÓN:</Text>
                <View style={styles.nextPreviewRow}>
                  {(() => {
                    const nextExGuide = resolveExerciseGuide(
                      circuit[currentExerciseIndex + 1].id ||
                      circuit[currentExerciseIndex + 1].imageKey
                    );
                    return (
                      <ExerciseMedia
                        gifUrl={nextExGuide.cdnGifUrl}
                        rawGifUrl={nextExGuide.rawGifUrl}
                        thumbnailUrl={nextExGuide.thumbnailUrl}
                        style={styles.nextPreviewThumb}
                        resizeMode="cover"
                      />
                    );
                  })()}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.nextPreviewName}>
                      {circuit[currentExerciseIndex + 1].name}
                    </Text>
                    <Text style={styles.nextPreviewReps}>
                      {circuit[currentExerciseIndex + 1].repsLabel}
                    </Text>
                    <Text style={styles.nextPreviewMuscles}>
                      {circuit[currentExerciseIndex + 1].muscles.join(', ')}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Botón Fijo para Saltar Descanso */}
          <View style={[styles.restFooterFixed, { paddingBottom: Math.max(insets.bottom, 8) }]}>
            <TouchableOpacity
              style={styles.skipRestBtn}
              onPress={advanceToNextExercise}
              activeOpacity={0.85}
            >
              <Ionicons name="play-skip-forward" size={18} color={Colors.text.inverse} />
              <Text style={styles.skipRestBtnText}>Saltar Descanso y Continuar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ================= VISTA 4: CELEBRACIÓN DE CIRCUITO ================= */}
      {view === 'celebration' && (
        <ScrollView
          style={styles.viewContainer}
          contentContainerStyle={[styles.celebrationCenter, { paddingBottom: Math.max(insets.bottom + 12, 24) }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.trophyGlowCircle}>
            <Ionicons name="trophy" size={56} color="#F59E0B" />
          </View>

          <Text style={styles.victoryTitle}>¡CIRCUITO CONQUISTADO!</Text>
          <Text style={styles.victorySubtitle}>
            Completaste todas las estaciones en {planName}
          </Text>

          <View style={styles.rewardCard}>
            <View style={styles.rewardXpRow}>
              <Ionicons name="sparkles" size={24} color={Colors.brand.accent} />
              <Text style={styles.rewardXpAmount}>+{xpReward} XP</Text>
            </View>
            <View style={[styles.statGainChip, { borderColor: STAT_LABEL_MAP[primaryCircuitStat].color }]}>
              <Text style={[styles.statGainChipText, { color: STAT_LABEL_MAP[primaryCircuitStat].color }]}>
                Atributo Principal: {STAT_LABEL_MAP[primaryCircuitStat].label}
              </Text>
            </View>
            <Text style={styles.rewardSubtext}>
              Experiencia calibrada directamente hacia tus músculos y rango de Cazador
            </Text>
          </View>

          {/* Resumen de Estaciones */}
          <View style={styles.conqueredStatsRow}>
            <View style={styles.conqueredStatItem}>
              <Text style={styles.conqueredStatVal}>{circuit.length}</Text>
              <Text style={styles.conqueredStatLabel}>Ejercicios</Text>
            </View>
            <View style={styles.conqueredDivider} />
            <View style={styles.conqueredStatItem}>
              <Text style={styles.conqueredStatVal}>100%</Text>
              <Text style={styles.conqueredStatLabel}>Completado</Text>
            </View>
            <View style={styles.conqueredDivider} />
            <View style={styles.conqueredStatItem}>
              <Text style={styles.conqueredStatVal}>Día {dayNumber}</Text>
              <Text style={styles.conqueredStatLabel}>Superado</Text>
            </View>
          </View>

          {/* Botón de Enfriamiento y Recuperación Táctica */}
          <TouchableOpacity
            style={styles.recoveryCoolDownBtn}
            onPress={() => {
              Haptics.light();
              setShowRecovery(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="body-outline" size={18} color="#10B981" />
            <Text style={styles.recoveryCoolDownBtnText}>
              Protocolo de Recuperación Táctica (3 min) ›
            </Text>
          </TouchableOpacity>

          {/* Botón Compartir Tarjeta de Victoria */}
          <TouchableOpacity
            style={[styles.recoveryCoolDownBtn, { borderColor: '#3B82F6', backgroundColor: 'rgba(59, 130, 246, 0.1)', marginTop: 8 }]}
            onPress={() => {
              Haptics.medium();
              setShowRaidShareModal(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="share-social-outline" size={18} color="#60A5FA" />
            <Text style={[styles.recoveryCoolDownBtnText, { color: '#60A5FA' }]}>
              Generar Tarjeta de Asalto Táctico ›
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.claimVictoryBtn, isClaiming && { opacity: 0.7 }]}
            onPress={handleClaimAndClose}
            disabled={isClaiming}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-done" size={22} color={Colors.text.inverse} />
            <Text style={styles.claimVictoryBtnText}>
              {isClaiming ? 'REGISTRANDO...' : 'RECLAMAR RECOMPENSA'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Modal de Recuperación Táctica */}
      <RecoveryModal
        visible={showRecovery}
        onClose={() => setShowRecovery(false)}
      />

      {/* Tarjeta de Victoria Compartible */}
      <RaidClearShareModal
        visible={showRaidShareModal}
        onClose={() => setShowRaidShareModal(false)}
        isBossRaid={isCustom && !!customCircuit?.title?.includes('Asalto')}
        bossName={isCustom ? (customCircuit?.title || 'Monarca del Abismo') : planName}
        bossTitle={isCustom ? (customCircuit?.subtitle || 'Mazmorra de Rango S') : `Entrenamiento Día ${dayNumber}`}
        rankBadge={user?.rank ? `RANGO ${user.rank}` : 'RANGO E'}
        hunterName={user?.name || 'Cazador Desconocido'}
        hunterLevel={user?.level || 1}
        xpEarned={xpReward}
        totalTimeMinutes={duration}
        streakDays={user?.streak || 1}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  viewContainer: {
    flex: 1,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.xs,
  },

  // Overview Header
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planBadge: {
    color: Colors.brand.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.8,
  },
  dayTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.base,
    fontWeight: 'bold',
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  xpBadgeText: {
    color: Colors.brand.accent,
    fontSize: 11,
    fontWeight: 'bold',
  },

  // Circuit Summary Card
  circuitSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryValue: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.xs,
    fontWeight: 'bold',
    marginTop: 2,
  },
  summaryLabel: {
    color: Colors.text.muted,
    fontSize: 9,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },

  // Calibration Tags
  calibrationTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.md,
  },
  calibTagCyan: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  calibTagCyanText: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  calibTagPurple: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  calibTagPurpleText: {
    color: '#A78BFA',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  calibTagGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  calibTagGreenText: {
    color: '#10B981',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  jointAlertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.bg.card,
    padding: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    marginBottom: Spacing.sm,
  },
  jointAlertTitle: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.3,
  },
  jointAlertSub: {
    color: Colors.text.secondary,
    fontSize: 11,
    lineHeight: 15,
  },
  kneePill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  kneePillText: {
    color: '#10B981',
    fontSize: 9,
    fontWeight: 'bold',
  },

  sectionHeader: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  circuitList: {
    flex: 1,
  },
  circuitItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  circuitItemCardDone: {
    opacity: 0.65,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  circuitItemCardNext: {
    borderColor: Colors.borderAccent,
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
  },
  circuitIndexBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circuitIndexBadgeDone: {
    backgroundColor: '#10B981',
  },
  circuitIndexBadgeNext: {
    backgroundColor: Colors.brand.accent,
  },
  circuitIndexText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontWeight: 'bold',
  },
  circuitIndexTextNext: {
    color: Colors.text.inverse,
  },
  circuitThumb: {
    width: 62,
    height: 62,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  circuitExName: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.xs,
    fontWeight: 'bold',
  },
  circuitExNameDone: {
    textDecorationLine: 'line-through',
    color: Colors.text.muted,
  },
  circuitExReps: {
    color: Colors.brand.accent,
    fontSize: 10,
    fontWeight: '600',
  },
  circuitExMuscles: {
    color: Colors.text.muted,
    fontSize: 9,
  },
  circuitExAction: {
    paddingLeft: 4,
  },
  doneText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: 'bold',
  },

  footerAction: {
    paddingVertical: Spacing.sm,
  },
  mainStartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: Spacing.md,
    shadowColor: Colors.brand.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  mainStartBtnText: {
    color: Colors.text.inverse,
    fontSize: Fonts.sizes.sm,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },

  // Workout Screen
  workoutHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  smallBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stationCounterText: {
    color: Colors.brand.accent,
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.8,
  },
  workoutExTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.sm,
    fontFamily: Fonts.bold,
  },
  voiceToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  techniqueToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    marginRight: 6,
  },
  techniqueToggleBtnActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  techniqueToggleText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  techniqueToggleTextActive: {
    color: Colors.text.inverse,
  },
  workoutFixedStage: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
  },
  circuitProgressBarTrack: {
    height: 4,
    backgroundColor: Colors.bg.secondary,
    borderRadius: Radius.full,
    overflow: 'hidden',
    marginVertical: Spacing.xs,
  },
  circuitProgressBarFill: {
    height: '100%',
    backgroundColor: Colors.brand.accent,
  },

  workoutScrollContent: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },

  // Robot Image & Laser Scanner
  robotImageWrapper: {
    position: 'relative',
    height: 210,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.borderAccent,
    backgroundColor: Colors.bg.deepCard,
  },
  robotImage: {
    width: '100%',
    height: '100%',
  },
  laserScannerLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 2,
    backgroundColor: Colors.brand.primary,
    shadowColor: Colors.brand.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  hologramHeaderOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hologramLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(7, 9, 15, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  hologramLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.brand.primary,
  },
  hologramLiveText: {
    color: Colors.brand.primary,
    fontSize: 9,
    fontWeight: 'bold',
  },
  hologramAngleText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '600',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  hologramMetricsRow: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    gap: 6,
  },
  jointMetricItem: {
    backgroundColor: 'rgba(7, 9, 15, 0.88)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  jointMetricLabel: {
    color: Colors.text.muted,
    fontSize: 8,
  },
  jointMetricTarget: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontWeight: 'bold',
  },

  // Briefing Box
  briefingNoticeCard: {
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    gap: 4,
  },
  briefingContainer: {
    gap: Spacing.sm,
  },
  circuitBriefingStepsList: {
    gap: 6,
    marginTop: 4,
  },
  circuitBriefingStepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  circuitBriefingStepItemActive: {
    borderColor: Colors.brand.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
  },
  circuitBriefingStepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  circuitBriefingStepBadgeActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  circuitBriefingStepNum: {
    color: Colors.text.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  circuitBriefingStepNumActive: {
    color: Colors.text.inverse,
  },
  circuitBriefingStepText: {
    flex: 1,
    color: Colors.text.secondary,
    fontSize: 12,
    lineHeight: 16,
  },
  circuitBriefingStepTextActive: {
    color: Colors.brand.primary,
    fontWeight: '600',
  },
  reviewGuideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  reviewGuideBtnText: {
    color: Colors.brand.accent,
    fontSize: 11,
    fontWeight: '600',
  },
  briefingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  briefingNoticeTitle: {
    color: Colors.brand.accent,
    fontSize: Fonts.sizes.xs,
    fontWeight: 'bold',
  },
  briefingNoticeSub: {
    color: Colors.text.secondary,
    fontSize: 11,
  },
  skipBriefingBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.brand.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    marginTop: 4,
  },
  skipBriefingBtnText: {
    color: Colors.text.inverse,
    fontSize: 10,
    fontWeight: 'bold',
  },

  // Panel de Cuenta Atrás Táctica de 3 Segundos
  countdownContainer: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.brand.primary,
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  countdownHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: Spacing.md,
  },
  countdownSystemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  countdownSystemText: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.brand.primary,
  },
  countdownCadenceHint: {
    color: Colors.text.muted,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  countdownCircleWrapper: {
    marginVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownOuterRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 3,
    borderColor: Colors.brand.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.brand.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
  },
  countdownRingCyan: {
    borderColor: Colors.brand.primary,
    shadowColor: Colors.brand.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
  },
  countdownRingViolet: {
    borderColor: Colors.brand.secondary,
    shadowColor: Colors.brand.secondary,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  countdownRingEmerald: {
    borderColor: '#10B981',
    shadowColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  countdownBigNumber: {
    fontSize: 56,
    fontFamily: Fonts.extrabold,
    textAlign: 'center',
    includeFontPadding: false,
  },
  countdownPostureAdvice: {
    color: Colors.text.primary,
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  countdownSubtext: {
    color: Colors.text.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  countdownSkipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.brand.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.full,
  },
  countdownSkipBtnText: {
    color: Colors.text.inverse,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },

  // Cadence Coach
  cadenceCoachBox: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  cadencePhaseRow: {
    flexDirection: 'row',
    gap: 6,
  },
  phasePill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  phasePillActiveDown: {
    borderColor: Colors.brand.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.16)',
  },
  phasePillActiveHold: {
    borderColor: '#F59E0B',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  phasePillActiveUp: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  phasePillName: {
    color: Colors.text.muted,
    fontSize: 9,
    fontWeight: 'bold',
  },
  phasePillSecs: {
    color: Colors.text.primary,
    fontSize: 11,
    fontWeight: 'bold',
  },
  cadenceCountdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cadenceCountdownCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 2,
    borderColor: Colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cadenceSecondsNumber: {
    color: Colors.brand.accent,
    fontSize: 32,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  cadencePhaseLabel: {
    color: Colors.text.muted,
    fontSize: 8,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  repsCounterCard: {
    flex: 1,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: 2,
  },
  repsDoneLabel: {
    color: Colors.text.muted,
    fontSize: 9,
    fontWeight: 'bold',
  },
  repsCountText: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.lg,
    fontWeight: 'bold',
  },
  repsTargetSub: {
    color: Colors.text.secondary,
    fontSize: 10,
  },

  cortexTipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cortexTipText: {
    flex: 1,
    color: Colors.text.secondary,
    fontSize: 10,
    lineHeight: 14,
  },

  workoutFooterActions: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: Spacing.sm,
  },
  mainStartWorkoutBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: 12,
  },
  mainStartWorkoutBtnText: {
    color: Colors.text.inverse,
    fontSize: Fonts.sizes.sm,
    fontWeight: 'bold',
  },
  pauseResumeBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    borderRadius: Radius.full,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pauseResumeText: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.xs,
    fontFamily: Fonts.bold,
  },
  nextRepManualBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.full,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  nextRepManualText: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.xs,
    fontFamily: Fonts.bold,
  },
  thumbZoneControlsCol: {
    flex: 1,
    gap: 8,
  },
  secondaryControlsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  finishExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: 14,
  },
  finishExerciseText: {
    color: Colors.text.inverse,
    fontSize: Fonts.sizes.sm,
    fontFamily: Fonts.bold,
    letterSpacing: 0.4,
  },

  // Rest Screen
  restScrollContent: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  restFooterFixed: {
    paddingTop: 8,
    paddingBottom: 4,
  },
  shadowBuffRestPill: {
    marginTop: 4,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: Colors.borderViolet,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  shadowBuffRestText: {
    color: '#C4B5FD',
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  statGainChip: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 6,
    marginBottom: 4,
    backgroundColor: Colors.bg.deepCard,
  },
  statGainChipText: {
    fontSize: 11.5,
    fontFamily: Fonts.bold,
  },
  restCenterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  restHeaderSection: {
    alignItems: 'center',
    gap: 4,
  },
  restBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  restBadgeText: {
    color: '#10B981',
    fontSize: 10,
    fontWeight: 'bold',
  },
  restTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.xl,
    fontWeight: 'bold',
  },
  restSubtitle: {
    color: Colors.text.muted,
    fontSize: 11,
    textAlign: 'center',
    maxWidth: 280,
  },
  restTimerCircle: {
    width: 114,
    height: 114,
    borderRadius: 57,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 3,
    borderColor: Colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.brand.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
  },
  restSecondsNumber: {
    color: Colors.brand.accent,
    fontSize: 48,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  restSecondsLabel: {
    color: Colors.text.muted,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  nextExercisePreviewCard: {
    width: '100%',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  nextExerciseBadge: {
    color: Colors.brand.accent,
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  nextPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  nextPreviewThumb: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
  },
  nextPreviewName: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.xs,
    fontWeight: 'bold',
  },
  nextPreviewReps: {
    color: Colors.brand.accent,
    fontSize: 10,
    fontWeight: '600',
  },
  nextPreviewMuscles: {
    color: Colors.text.muted,
    fontSize: 9,
  },
  skipRestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    width: '100%',
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: Spacing.md,
  },
  skipRestBtnText: {
    color: Colors.text.inverse,
    fontSize: Fonts.sizes.sm,
    fontWeight: 'bold',
  },

  // Celebration Screen
  celebrationCenter: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.base,
  },
  trophyGlowCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 2,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  victoryTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.xl,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  victorySubtitle: {
    color: Colors.text.muted,
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 280,
  },
  rewardCard: {
    width: '100%',
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    borderWidth: 1.5,
    borderColor: Colors.brand.primary,
    alignItems: 'center',
    gap: 4,
  },
  rewardXpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rewardXpAmount: {
    color: Colors.brand.accent,
    fontSize: 28,
    fontWeight: 'bold',
  },
  rewardSubtext: {
    color: Colors.text.secondary,
    fontSize: 11,
    textAlign: 'center',
  },
  conqueredStatsRow: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: Colors.bg.secondary,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  conqueredStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  conqueredStatVal: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.sm,
    fontWeight: 'bold',
  },
  conqueredStatLabel: {
    color: Colors.text.muted,
    fontSize: 9,
    marginTop: 2,
  },
  conqueredDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
  recoveryCoolDownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  recoveryCoolDownBtnText: {
    color: '#10B981',
    fontSize: Fonts.sizes.xs,
    fontWeight: 'bold',
  },
  claimVictoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
  },
  claimVictoryBtnText: {
    color: Colors.text.inverse,
    fontSize: Fonts.sizes.sm,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});
