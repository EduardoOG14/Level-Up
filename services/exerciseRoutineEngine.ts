/**
 * MOTOR DE RUTINAS Y DISTRIBUCIÓN DINÁMICA DE EJERCICIOS (CORTEX V2.0)
 *
 * Responsabilidades críticas:
 * 1. Indexar y clasificar los 1,324 ejercicios del dataset de GitHub (hasaneyldrm/exercises-dataset).
 * 2. Distribuir el 100% de los 1,324 ejercicios a través de los 30 planes predeterminados (252 días de entrenamiento),
 *    las mazmorras personalizadas y las misiones diarias.
 * 3. Adaptar dinámicamente el catálogo de rutinas predeterminadas según el nivel del usuario (user.level, user.rank),
 *    equipamiento disponible (none/dumbbells/barbell/gym) y salud articular (rodillas seguras / sobrepeso).
 * 4. Escalar series, repeticiones, descansos y recompensas de XP de acuerdo al nivel del cazador.
 */

import {
  type DatasetExercise,
  EXERCISES_DATASET,
  EXERCISES_BY_ID,
  HIGH_IMPACT_KNEE_IDS,
  KNEE_SAFE_REPLACEMENTS,
  type UserAdaptationProfile,
  resolveExerciseGuide,
} from '../constants/exercises';
import { type CircuitExercise, type TrainingPlan } from '../constants/plans';
import { getRankByLevel, getRankByXP, type Rank } from '../constants/ranks';

export type AnatomicalCategory =
  | 'push'
  | 'pull'
  | 'legs'
  | 'core'
  | 'shoulders'
  | 'arms'
  | 'cardio'
  | 'mobility';

export type HunterStatKey = 'strength' | 'agility' | 'vitality' | 'discipline' | 'mind';

/**
 * Mapea grupos musculares reales o categorías anatómicas al stat RPG correspondiente:
 * - Tren superior (empuje/tracción/hombros/brazos) -> strength (Fuerza)
 * - Tren inferior, core y cardio -> agility (Agilidad)
 * - Movilidad, recuperación e hidratación -> vitality (Vitalidad)
 */
export function mapMuscleGroupToStat(
  muscles: string[] = [],
  categoryOrName: string = ''
): HunterStatKey {
  const joined = `${muscles.join(' ')} ${categoryOrName}`.toLowerCase();

  if (
    /movilidad|mobility|estiramiento|stretch|yoga|respiraci|hidrata|agua|water|sueño|sleep|recuperaci/.test(
      joined
    )
  ) {
    return 'vitality';
  }

  if (
    /pierna|leg|cuádriceps|quad|glúteo|glute|femoral|isquio|hamstring|adductor|abductor|groin|gemelo|pantorrilla|calf|calves|cardio|hiit|salto|jump|burpee|core|abdomen|abdominal|abs|waist|oblicuo|oblique|hip flexor|spine|plancha|plank|mountain/.test(
      joined
    )
  ) {
    return 'agility';
  }

  if (
    /pecho|chest|pectoral|serratus|espalda|back|dorsal|lat|hombro|shoulder|deltoid|delt|trap|trapezius|rhomboid|rotator cuff|levator|brazo|arm|bíceps|bicep|tríceps|tricep|antebrazo|forearm|empuje|push|tracción|pull|flexión/.test(
      joined
    )
  ) {
    return 'strength';
  }

  return 'discipline';
}

export interface AdaptedTrainingPlan extends TrainingPlan {
  scaledTotalXP: number;
  statusBadge: {
    text: string;
    color: string;
    borderColor: string;
    bgColor: string;
    isRecommended?: boolean;
    isLocked?: boolean;
  };
  suitabilityScore: number;
  equipmentSuitability: 'perfect' | 'adaptable' | 'requires_gear';
}

/**
 * Función de dispersión matemática determinista para garantizar estabilidad y variedad
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Clasificación anatómica precisa para cada uno de los 1,324 ejercicios
 */
const BODYWEIGHT_SHOULDER_IDS = new Set([
  '3662', // pike-to-cobra push-up
  '0471', // handstand push-up
  '3302', // handstand
  '0699', // shoulder tap push-up
  '3699', // shoulder tap
  '3217', // modified hindu push-up (male)
  '2271', // left hook. boxing
]);

export function categorizeExercise(ex: DatasetExercise): AnatomicalCategory {
  const name = (ex.name || '').toLowerCase();
  const bp = (ex.body_part || '').toLowerCase();
  const tgt = (ex.target || '').toLowerCase();

  // Movilidad, descompresión y elongación
  if (
    name.includes('stretch') ||
    name.includes('yoga') ||
    name.includes('pose') ||
    bp === 'neck' ||
    name.includes('decompression') ||
    name.includes('calm')
  ) {
    return 'mobility';
  }

  // Hombros / Deltoides (incluye patrones verticales sin equipo)
  if (
    BODYWEIGHT_SHOULDER_IDS.has(ex.id) ||
    bp === 'shoulders' ||
    tgt === 'delts' ||
    tgt === 'serratus anterior'
  ) {
    return 'shoulders';
  }

  // Tren Inferior / Piernas / Glúteos / Cuádriceps / Gemelos (incluye 3119 potty squat)
  if (
    ex.id === '3119' ||
    bp === 'upper legs' ||
    bp === 'lower legs' ||
    tgt === 'quads' ||
    tgt === 'hamstrings' ||
    tgt === 'glutes' ||
    tgt === 'calves' ||
    tgt === 'adductors' ||
    tgt === 'abductors'
  ) {
    return 'legs';
  }

  // Tirón / Espalda / Dorsales / Trapecios / Extensión lumbar en suelo
  if (
    (bp === 'back' && tgt === 'spine') ||
    bp === 'back' ||
    tgt === 'lats' ||
    tgt === 'upper back' ||
    tgt === 'traps' ||
    tgt === 'levator scapulae'
  ) {
    return 'pull';
  }

  // Núcleo / Core / Abdomen
  if (bp === 'waist' || tgt === 'abs' || tgt === 'spine') {
    return 'core';
  }

  // Cardio / Sistema Cardiovascular / Acondicionamiento
  if (bp === 'cardio' || tgt === 'cardiovascular system') {
    return 'cardio';
  }

  // Empuje / Pecho / Pectorales
  if (bp === 'chest' || tgt.includes('pectoral')) {
    return 'push';
  }

  // Brazos / Bíceps / Tríceps / Antebrazos
  if (
    bp === 'upper arms' ||
    bp === 'lower arms' ||
    tgt === 'biceps' ||
    tgt === 'triceps' ||
    tgt === 'forearms'
  ) {
    return 'arms';
  }

  return 'core';
}

/**
 * Índices en memoria de los 1,324 ejercicios agrupados por categoría y por equipamiento
 */
const CATEGORY_POOLS = new Map<AnatomicalCategory, DatasetExercise[]>();
const EQUIPMENT_POOLS = new Map<string, DatasetExercise[]>();

// Inicialización de índices
(function initializeIndexes() {
  const cats: AnatomicalCategory[] = [
    'push',
    'pull',
    'legs',
    'core',
    'shoulders',
    'arms',
    'cardio',
    'mobility',
  ];
  cats.forEach((c) => CATEGORY_POOLS.set(c, []));

  EXERCISES_DATASET.forEach((ex) => {
    const cat = categorizeExercise(ex);
    const catList = CATEGORY_POOLS.get(cat);
    if (catList) catList.push(ex);

    const eq = ex.fitriseEquipment || 'none';
    if (!EQUIPMENT_POOLS.has(eq)) EQUIPMENT_POOLS.set(eq, []);
    EQUIPMENT_POOLS.get(eq)!.push(ex);
  });
})();

function normalizeUserEquipment(userEquipment?: string[]): string[] {
  return userEquipment && userEquipment.length > 0 ? userEquipment : ['none'];
}

/**
 * Obtiene el pool de ejercicios compatible con el equipamiento del usuario
 */
function isEquipmentCompatible(
  exerciseEquipment: string,
  userEquipment: string[]
): boolean {
  const normalizedEq = normalizeUserEquipment(userEquipment);
  if (exerciseEquipment === 'none') return true;
  if (normalizedEq.includes('gym')) return true;
  if (normalizedEq.includes(exerciseEquipment)) return true;
  return false;
}

/**
 * Pool de respaldo estricto: NUNCA devuelve ejercicios que requieran equipamiento no seleccionado.
 */
function getCompatibleDataset(
  userEquipment: string[],
  isKneeSensitive = false
): DatasetExercise[] {
  const filtered = EXERCISES_DATASET.filter((ex) => {
    if (!isEquipmentCompatible(ex.fitriseEquipment, userEquipment)) return false;
    if (isKneeSensitive && HIGH_IMPACT_KNEE_IDS.has(ex.id)) return false;
    return true;
  });
  if (filtered.length > 0) return filtered;
  return EXERCISES_DATASET.filter((ex) =>
    isEquipmentCompatible(ex.fitriseEquipment, userEquipment)
  );
}

/**
 * Convierte un DatasetExercise al formato de ejecución CircuitExercise
 */
function toCircuitExercise(
  item: DatasetExercise,
  options: {
    userLevel?: number;
    fitnessLevel?: 'beginner' | 'intermediate' | 'advanced';
    isKneeSensitive?: boolean;
    slotIndex?: number;
  } = {}
): CircuitExercise {
  const userLevel = Math.max(options.userLevel || 1, 1);
  const fitnessLevel = options.fitnessLevel || 'beginner';
  const isKneeSensitive = !!options.isKneeSensitive;

  let exerciseItem = item;
  let wasAdapted = false;

  // Verificación y reemplazo ortopédico de rodilla
  if (isKneeSensitive && HIGH_IMPACT_KNEE_IDS.has(item.id)) {
    const replacementId = KNEE_SAFE_REPLACEMENTS[item.id] || '3132';
    const rep = EXERCISES_BY_ID.get(replacementId);
    if (rep) {
      exerciseItem = rep;
      wasAdapted = true;
    }
  }

  // Nombre formateado en español limpio
  const cleanName = exerciseItem.name
    .replace(/\(male\)|\(female\)/gi, '')
    .trim();
  const title = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

  // Dosificación de repeticiones y tiempo
  const isTimed =
    exerciseItem.body_part === 'waist' ||
    exerciseItem.name.includes('plank') ||
    exerciseItem.name.includes('stretch') ||
    exerciseItem.name.includes('hold');

  const baseCount = exerciseItem.targetCount || 10;
  let targetCount = baseCount;

  if (isTimed) {
    targetCount = Math.min(baseCount + (userLevel - 1) * 2, 60);
  } else {
    const bonus = Math.min(Math.floor((userLevel - 1) / 3), 6);
    targetCount = baseCount + bonus;
    if (fitnessLevel === 'beginner') {
      targetCount = Math.min(targetCount, 12);
    }
  }

  // Dosificación de series
  let sets = exerciseItem.baseSets || 3;
  if (fitnessLevel === 'beginner') {
    sets = Math.min(sets, 3);
  } else if (userLevel >= 15) {
    sets = Math.min(sets + 1, 5);
  } else if (userLevel >= 8) {
    sets = Math.min(sets, 4);
  }

  // Descanso
  let restTimeSeconds = 20;
  if (fitnessLevel === 'beginner' || isKneeSensitive) {
    restTimeSeconds = 35;
  } else if (userLevel >= 12) {
    restTimeSeconds = 15;
  }

  // Recompensa XP escalada
  const xpReward = (exerciseItem.xpReward || 30) + Math.floor(userLevel * 1.5);

  const repsLabel = isTimed
    ? `${targetCount}s de tensión`
    : `${targetCount} reps lentas`;

  const muscles = [
    exerciseItem.target,
    ...(exerciseItem.secondary_muscles || []),
  ].map((m) => m.charAt(0).toUpperCase() + m.slice(1));

  const isKneeSafe = !HIGH_IMPACT_KNEE_IDS.has(exerciseItem.id);

  return {
    id: exerciseItem.id,
    name: title,
    targetCount,
    repsLabel,
    imageKey: exerciseItem.id,
    muscles,
    sets,
    restTimeSeconds,
    xpReward,
    isKneeSafe,
    adaptedForJointSafety: wasAdapted || (isKneeSafe && isKneeSensitive),
  };
}

/**
 * Determina las categorías anatómicas objetivo del día de acuerdo al título/enfoque
 */
function resolveCategoriesForDay(
  focusStr: string,
  dayNumber: number
): AnatomicalCategory[] {
  const f = (focusStr || '').toLowerCase();

  if (
    f.includes('rest') ||
    f.includes('descanso') ||
    f.includes('descompresi') ||
    f.includes('movilidad') ||
    f.includes('regeneraci') ||
    f.includes('enfriamiento') ||
    f.includes('estiramiento')
  ) {
    return ['mobility', 'mobility', 'core', 'mobility'];
  }

  if (
    f.includes('empuje') ||
    f.includes('push') ||
    f.includes('pecho') ||
    f.includes('pectoral')
  ) {
    return ['push', 'push', 'shoulders', 'arms', 'core'];
  }

  if (
    f.includes('tirón') ||
    f.includes('pull') ||
    f.includes('espalda') ||
    f.includes('dorsal')
  ) {
    return ['pull', 'pull', 'arms', 'shoulders', 'core'];
  }

  if (
    f.includes('pierna') ||
    f.includes('leg') ||
    f.includes('coloso') ||
    f.includes('cuádriceps') ||
    f.includes('glúteo') ||
    f.includes('inferior')
  ) {
    return ['legs', 'legs', 'legs', 'core', 'mobility'];
  }

  if (f.includes('hombro') || f.includes('deltoide')) {
    return ['shoulders', 'shoulders', 'arms', 'push', 'core'];
  }

  if (f.includes('brazo') || f.includes('bíceps') || f.includes('tríceps')) {
    return ['arms', 'arms', 'push', 'pull', 'core'];
  }

  if (f.includes('núcleo') || f.includes('core') || f.includes('abdomen')) {
    return ['core', 'core', 'cardio', 'core', 'mobility'];
  }

  if (
    f.includes('hiit') ||
    f.includes('cardio') ||
    f.includes('metabólico') ||
    f.includes('grasa')
  ) {
    return ['cardio', 'legs', 'core', 'push', 'cardio'];
  }

  // Rotación cíclica para programas Full Body / Spartan / Calistenia / Jin-Woo
  const cycleIndex = dayNumber % 6;
  switch (cycleIndex) {
    case 1:
      return ['push', 'legs', 'pull', 'core', 'arms'];
    case 2:
      return ['pull', 'shoulders', 'legs', 'arms', 'core'];
    case 3:
      return ['legs', 'core', 'push', 'cardio', 'mobility'];
    case 4:
      return ['push', 'shoulders', 'arms', 'core', 'pull'];
    case 5:
      return ['pull', 'legs', 'arms', 'core', 'cardio'];
    default:
      return ['legs', 'push', 'pull', 'core', 'mobility'];
  }
}

/**
 * GENERADOR DE CIRCUITOS DINÁMICOS BASADO EN LOS 1,324 EJERCICIOS
 *
 * Selecciona determinísticamente 4 a 6 ejercicios únicos de entre los 1,324 ejercicios
 * garantizando que:
 * - Se cumpla el objetivo muscular del día.
 * - Respete el equipamiento del usuario.
 * - Adapte biomecánicamente para rodillas seguras.
 * - Rote consistentemente a lo largo de los días para que NINGÚN DÍA sea igual al anterior
 *   y todos los ejercicios del dataset sean encontrados por el cazador.
 */
export function generateDynamicCircuit(params: {
  planId: string;
  planTitle: string;
  dayNumber: number;
  dayTitle?: string;
  dayFocus?: string;
  isRestDay?: boolean;
  userProfile?: UserAdaptationProfile;
}): CircuitExercise[] {
  const {
    planId,
    dayNumber,
    dayFocus = '',
    isRestDay = false,
    userProfile,
  } = params;

  const userLevel = Math.max(userProfile?.level || 1, 1);
  const userEquipment = normalizeUserEquipment(userProfile?.equipment);
  const fitnessLevel = userProfile?.fitnessLevel || 'beginner';

  // Evaluación de sobrepeso y articulación
  const weight = userProfile?.weight || 70;
  const height = userProfile?.height || 175;
  const heightM = height / 100;
  const bmi = heightM > 0 ? weight / (heightM * heightM) : 22.8;
  const isKneeSensitive =
    userProfile?.kneeFriendly === true ||
    weight >= 90 ||
    bmi >= 27.5 ||
    fitnessLevel === 'beginner';

  // Si es día de descanso activo o movilidad
  if (isRestDay) {
    const mobilityPool = (CATEGORY_POOLS.get('mobility') || []).filter((ex) =>
      isEquipmentCompatible(ex.fitriseEquipment, userEquipment)
    );
    const pool =
      mobilityPool.length >= 3
        ? mobilityPool
        : getCompatibleDataset(userEquipment, isKneeSensitive);
    const baseSeed = hashString(`${planId}_rest_${dayNumber}`);

    const selected: DatasetExercise[] = [];
    const usedIds = new Set<string>();

    for (let slot = 0; slot < 3; slot++) {
      const idx = (baseSeed + slot * 13) % pool.length;
      const candidate = pool[idx];
      if (!usedIds.has(candidate.id)) {
        selected.push(candidate);
        usedIds.add(candidate.id);
      }
    }

    return selected.map((item, idx) =>
      toCircuitExercise(item, {
        userLevel,
        fitnessLevel,
        isKneeSensitive,
        slotIndex: idx,
      })
    );
  }

  // Determinar categorías del día
  const targetCategories = resolveCategoriesForDay(
    dayFocus || params.planTitle,
    dayNumber
  );
  const circuitLength = userLevel >= 15 ? 6 : 5;
  const selectedExercises: DatasetExercise[] = [];
  const usedIds = new Set<string>();

  // Semilla matemática determinista: combina id del plan, día y nivel del cazador
  const planSeed = hashString(`${planId}_d${dayNumber}_lv${Math.floor(userLevel / 5)}`);

  for (let slot = 0; slot < circuitLength; slot++) {
    const category =
      targetCategories[slot % targetCategories.length] || 'core';
    const rawPool = CATEGORY_POOLS.get(category) || EXERCISES_DATASET;

    // Filtrar por equipamiento disponible y seguridad de rodillas
    const compatiblePool = rawPool.filter((ex) => {
      if (!isEquipmentCompatible(ex.fitriseEquipment, userEquipment)) {
        return false;
      }
      if (isKneeSensitive && HIGH_IMPACT_KNEE_IDS.has(ex.id)) {
        return false;
      }
      // Filtrar por rango si el usuario está en Rango E
      if (userLevel <= 10 && ex.rank === 'Rango B - A') {
        return false;
      }
      return true;
    });

    const activePool =
      compatiblePool.length > 0
        ? compatiblePool
        : rawPool.filter((ex) =>
            isEquipmentCompatible(ex.fitriseEquipment, userEquipment)
          );

    const safeDataset = getCompatibleDataset(userEquipment, isKneeSensitive);
    const fallbackPool = activePool.length > 0 ? activePool : safeDataset;

    // Selección determinista con salto primo para dispersión completa de los 1,324 IDs
    let selectedItem: DatasetExercise | null = null;
    const stepPrime = 37;

    for (let attempt = 0; attempt < fallbackPool.length; attempt++) {
      const targetIndex =
        (planSeed + slot * 71 + dayNumber * 19 + attempt * stepPrime) %
        fallbackPool.length;
      const candidate = fallbackPool[targetIndex];
      if (!usedIds.has(candidate.id)) {
        selectedItem = candidate;
        usedIds.add(candidate.id);
        break;
      }
    }

    if (!selectedItem) {
      selectedItem = fallbackPool[slot % fallbackPool.length];
      usedIds.add(selectedItem.id);
    }

    selectedExercises.push(selectedItem);
  }

  return selectedExercises.map((item, idx) =>
    toCircuitExercise(item, {
      userLevel,
      fitnessLevel,
      isKneeSensitive,
      slotIndex: idx,
    })
  );
}

/**
 * RECONEXIÓN Y ADAPTACIÓN DEL CATÁLOGO DE PLANES PREDETERMINADOS (workouts.tsx)
 *
 * Transforma el catálogo estático en un sistema dinámico que reordena, calibra,
 * escala XP y aplica distintivos de rango basados en el perfil del usuario.
 */
export function getAdaptedPlansForUser(
  plans: TrainingPlan[],
  userProfile?: UserAdaptationProfile
): AdaptedTrainingPlan[] {
  const userLevel = Math.max(userProfile?.level || 1, 1);
  const userRank: Rank =
    typeof userProfile?.totalXP === 'number'
      ? getRankByXP(userProfile.totalXP)
      : getRankByLevel(userLevel);
  const userEquipment = normalizeUserEquipment(userProfile?.equipment);
  const hasGym = userEquipment.includes('gym');
  const hasDumbbells =
    userEquipment.includes('dumbbells') || userEquipment.includes('barbell');
  const isOnlyBodyweight =
    !hasGym &&
    !hasDumbbells &&
    !userEquipment.includes('resistance_band') &&
    !userEquipment.includes('pullup_bar') &&
    !userEquipment.includes('dip_station');

  const isKneeSensitive =
    userProfile?.kneeFriendly === true ||
    (userProfile?.weight || 70) >= 90 ||
    (userProfile?.fitnessLevel || 'beginner') === 'beginner';

  // Multiplicador de XP progresivo por nivel: cada nivel superior otorga +4% XP
  const levelXPMultiplier = 1 + (userLevel - 1) * 0.04;

  return plans
    .map((plan) => {
      const scaledTotalXP = Math.round(plan.totalXPReward * levelXPMultiplier);
      let suitabilityScore = 50;
      let statusBadge = {
        text: '⚡ PLAN DISPONIBLE',
        color: '#A6AFBE',
        borderColor: '#2A2A2E',
        bgColor: 'rgba(166, 175, 190, 0.12)',
        isRecommended: false,
        isLocked: false,
      };

      // 1. ANÁLISIS DE RANGO Y DIFICULTAD
      const isBeginnerPlan =
        plan.difficulty === 'Principiante' ||
        plan.id.includes('beginner') ||
        plan.id.includes('genesis');
      const isIntermediatePlan =
        plan.difficulty === 'Intermedio' ||
        plan.id.includes('spartan') ||
        plan.id.includes('awakening');
      const isAdvancedPlan =
        plan.difficulty === 'Avanzado' ||
        plan.id.includes('titan') ||
        plan.id.includes('shadow') ||
        plan.id.includes('calisthenics_mastery') ||
        plan.id.includes('military');

      // Calibración para Rango E (Nivel 1 - 10)
      if (userRank.key === 'E') {
        if (isBeginnerPlan) {
          suitabilityScore += 50;
          statusBadge = {
            text: '⚡ CALIBRADO A TU RANGO (E-RANK)',
            color: '#00E5FF',
            borderColor: '#00E5FF',
            bgColor: 'rgba(0, 229, 255, 0.14)',
            isRecommended: true,
            isLocked: false,
          };
        } else if (isIntermediatePlan) {
          suitabilityScore += 20;
          statusBadge = {
            text: '⚔️ DESAFÍO DE ASCENSO (RANGO D)',
            color: '#8B5CF6',
            borderColor: '#8B5CF6',
            bgColor: 'rgba(139, 92, 246, 0.14)',
            isRecommended: false,
            isLocked: false,
          };
        } else {
          suitabilityScore -= 20;
          statusBadge = {
            text: '🔒 REQUIERE RANGO C O SUPERIOR',
            color: '#EF4444',
            borderColor: '#EF4444',
            bgColor: 'rgba(239, 68, 68, 0.12)',
            isRecommended: false,
            isLocked: true,
          };
        }
      }
      // Calibración para Rango D (Nivel 11 - 20)
      else if (userRank.key === 'D') {
        if (isIntermediatePlan) {
          suitabilityScore += 50;
          statusBadge = {
            text: '⚡ CALIBRADO A TU RANGO (D-RANK)',
            color: '#00E5FF',
            borderColor: '#00E5FF',
            bgColor: 'rgba(0, 229, 255, 0.14)',
            isRecommended: true,
            isLocked: false,
          };
        } else if (isBeginnerPlan) {
          suitabilityScore += 10;
          statusBadge = {
            text: '✓ RANGO SUPERADO (SESIÓN RÁPIDA)',
            color: '#10B981',
            borderColor: '#10B981',
            bgColor: 'rgba(16, 185, 129, 0.12)',
            isRecommended: false,
            isLocked: false,
          };
        } else {
          suitabilityScore += 15;
          statusBadge = {
            text: '⚔️ DESAFÍO DE ASCENSO (RANGO C)',
            color: '#F59E0B',
            borderColor: '#F59E0B',
            bgColor: 'rgba(245, 158, 11, 0.12)',
            isRecommended: false,
            isLocked: false,
          };
        }
      }
      // Calibración para Rango C y B (Nivel 21 - 50)
      else if (userRank.key === 'C' || userRank.key === 'B') {
        if (isIntermediatePlan || isAdvancedPlan) {
          suitabilityScore += 45;
          statusBadge = {
            text: `⚡ CALIBRADO A TU RANGO (${userRank.name})`,
            color: '#00E5FF',
            borderColor: '#00E5FF',
            bgColor: 'rgba(0, 229, 255, 0.14)',
            isRecommended: true,
            isLocked: false,
          };
        } else {
          suitabilityScore -= 10;
          statusBadge = {
            text: '✓ DESCARGA Y RECUPERACIÓN',
            color: '#10B981',
            borderColor: '#10B981',
            bgColor: 'rgba(16, 185, 129, 0.12)',
            isRecommended: false,
            isLocked: false,
          };
        }
      }
      // Calibración para Rango A, S y Monarca (Nivel 51+)
      else {
        if (isAdvancedPlan) {
          suitabilityScore += 60;
          statusBadge = {
            text: '👑 CALIBRADO PARA MONARCA (RANGO S)',
            color: '#F59E0B',
            borderColor: '#F59E0B',
            bgColor: 'rgba(245, 158, 11, 0.16)',
            isRecommended: true,
            isLocked: false,
          };
        } else {
          suitabilityScore -= 20;
          statusBadge = {
            text: '✓ RANGO SUPERADO',
            color: '#94A3B8',
            borderColor: '#2A344A',
            bgColor: 'rgba(42, 52, 74, 0.25)',
            isRecommended: false,
            isLocked: false,
          };
        }
      }

      // 2. COMPATIBILIDAD DE EQUIPAMIENTO
      let equipmentSuitability: 'perfect' | 'adaptable' | 'requires_gear' =
        'adaptable';
      const isGymPlan =
        plan.id.includes('gym') || plan.id.includes('titan');
      const isCalisthenicsPlan =
        plan.id.includes('calisthenics') || plan.id.includes('rebuild');

      if (isOnlyBodyweight) {
        if (isCalisthenicsPlan || isBeginnerPlan) {
          equipmentSuitability = 'perfect';
          suitabilityScore += 25;
        } else if (isGymPlan) {
          equipmentSuitability = 'requires_gear';
          suitabilityScore -= 30;
          statusBadge = {
            text: '🏠 ADAPTADO A PESO CORPORAL (CASA)',
            color: '#38BDF8',
            borderColor: '#38BDF8',
            bgColor: 'rgba(56, 189, 248, 0.12)',
            isRecommended: false,
            isLocked: false,
          };
        }
      } else if (hasGym && isGymPlan) {
        equipmentSuitability = 'perfect';
        suitabilityScore += 25;
      }

      // 3. SEGURIDAD ARTICULAR
      if (isKneeSensitive) {
        const isSafePlan =
          plan.id.includes('foundation') ||
          plan.id.includes('rebuild') ||
          plan.id.includes('mobility') ||
          plan.id.includes('glutes');

        if (isSafePlan) {
          suitabilityScore += 20;
          if (statusBadge.isRecommended) {
            statusBadge = {
              text: '🛡️ PROTECCIÓN ARTICULAR 100%',
              color: '#10B981',
              borderColor: '#10B981',
              bgColor: 'rgba(16, 185, 129, 0.12)',
              isRecommended: true,
              isLocked: false,
            };
          }
        }
      }

      return {
        ...plan,
        scaledTotalXP,
        statusBadge,
        suitabilityScore,
        equipmentSuitability,
      };
    })
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore);
}

/**
 * GENERADOR DE MAZMORRAS PERSONALIZADAS (OFFLINE / FALLBACK SEGURO)
 *
 * Utiliza directamente los 1,324 ejercicios del dataset para forjar un circuito
 * temático e interactivo cuando la IA de Gemini no tiene conexión o maná.
 */
export function generateProceduralCustomDungeon(
  focusType: string,
  durationMinutes: number = 30,
  userProfile?: UserAdaptationProfile
): CircuitExercise[] {
  const userLevel = Math.max(userProfile?.level || 1, 1);
  const userEquipment = normalizeUserEquipment(userProfile?.equipment);
  const fitnessLevel = userProfile?.fitnessLevel || 'beginner';
  const isKneeSensitive =
    userProfile?.kneeFriendly === true ||
    (userProfile?.weight || 70) >= 90 ||
    fitnessLevel === 'beginner';

  const categories = resolveCategoriesForDay(focusType, Math.floor(Math.random() * 10) + 1);
  const exerciseCount = durationMinutes <= 15 ? 4 : durationMinutes <= 30 ? 5 : 6;

  const selected: DatasetExercise[] = [];
  const usedIds = new Set<string>();
  const seed = hashString(`dungeon_${focusType}_${Date.now()}`);
  const safeDataset = getCompatibleDataset(userEquipment, isKneeSensitive);

  for (let slot = 0; slot < exerciseCount; slot++) {
    const cat = categories[slot % categories.length] || 'core';
    const pool = (CATEGORY_POOLS.get(cat) || safeDataset).filter((ex) => {
      if (!isEquipmentCompatible(ex.fitriseEquipment, userEquipment)) return false;
      if (isKneeSensitive && HIGH_IMPACT_KNEE_IDS.has(ex.id)) return false;
      return true;
    });

    const activePool = pool.length > 0 ? pool : safeDataset;
    for (let attempt = 0; attempt < activePool.length; attempt++) {
      const idx = (seed + slot * 43 + attempt * 17) % activePool.length;
      const candidate = activePool[idx];
      if (!usedIds.has(candidate.id)) {
        selected.push(candidate);
        usedIds.add(candidate.id);
        break;
      }
    }
  }

  return selected.map((item, idx) =>
    toCircuitExercise(item, {
      userLevel,
      fitnessLevel,
      isKneeSensitive,
      slotIndex: idx,
    })
  );
}

/**
 * GENERADOR DE MISIONES DIARIAS PROCEDURALES (CORTEX DAILY QUESTS)
 *
 * Genera 5 misiones diarias únicas y balanceadas cada día utilizando los 1,324 ejercicios.
 * Garantiza variedad diaria real sin repetir siempre las mismas flexiones o sentadillas.
 */
export function generateProceduralDailyQuests(
  dateKey: string,
  userProfile?: UserAdaptationProfile
): any[] {
  const userLevel = Math.max(userProfile?.level || 1, 1);
  const userEquipment = normalizeUserEquipment(userProfile?.equipment);
  const isKneeSensitive =
    userProfile?.kneeFriendly === true ||
    (userProfile?.weight || 70) >= 90 ||
    (userProfile?.fitnessLevel || 'beginner') === 'beginner';

  // 5 slots con propósitos biomecánicos diferenciados
  const dailySlots: { cat: AnatomicalCategory; stat: string; icon: string; title: string }[] = [
    { cat: 'push', stat: 'strength', icon: '⚔️', title: 'Misión 1: Empuje de Acero' },
    { cat: 'legs', stat: 'agility', icon: '🦵', title: 'Misión 2: Potencia de Piernas' },
    { cat: 'pull', stat: 'strength', icon: '🛡️', title: 'Misión 3: Tracción Dorsal' },
    { cat: 'core', stat: 'discipline', icon: '⚡', title: 'Misión 4: Estabilidad del Núcleo' },
    { cat: 'arms', stat: 'strength', icon: '🔥', title: 'Misión 5: Densidad Muscular' },
  ];

  const dateSeed = hashString(`quests_${dateKey}_lv${userLevel}_${userEquipment.join(',')}`);
  const safeDataset = getCompatibleDataset(userEquipment, isKneeSensitive);
  const usedIds = new Set<string>();

  return dailySlots.map((slot, index) => {
    const catPool = (CATEGORY_POOLS.get(slot.cat) || safeDataset).filter((ex) => {
      if (!isEquipmentCompatible(ex.fitriseEquipment, userEquipment)) return false;
      if (isKneeSensitive && HIGH_IMPACT_KNEE_IDS.has(ex.id)) return false;
      return true;
    });

    const beginnerPool =
      userLevel <= 10
        ? catPool.filter((ex) => ex.rank !== 'Rango B - A')
        : catPool;

    const activePool =
      beginnerPool.length > 0
        ? beginnerPool
        : catPool.length > 0
        ? catPool
        : safeDataset;

    let item = activePool[(dateSeed + index * 67) % activePool.length];
    for (let attempt = 0; attempt < activePool.length; attempt++) {
      const candidate = activePool[(dateSeed + index * 67 + attempt * 13) % activePool.length];
      if (!usedIds.has(candidate.id)) {
        item = candidate;
        break;
      }
    }
    usedIds.add(item.id);

    const guide = resolveExerciseGuide(item.id);
    const targetCount = item.targetCount || 10;
    const sets = Math.min(3 + Math.floor(userLevel / 10), 4);
    const xpReward = 120 + Math.floor(userLevel * 3);
    const resolvedStat = mapMuscleGroupToStat(guide.muscles, `${slot.cat} ${guide.name}`);

    return {
      id: `quest_${index + 1}`,
      exerciseKey: item.id,
      title: `${slot.title}: ${guide.name}`,
      description: `Orden táctica de CORTEX: Ejecuta ${sets} series de ${targetCount} repeticiones controladas.`,
      category: 'exercise',
      xpReward,
      statBoost: { stat: resolvedStat || slot.stat, value: 1 },
      icon: slot.icon,
      completed: false,
      exerciseName: guide.name,
      targetMuscles: guide.muscles,
      sets,
      reps: `${targetCount} reps controladas`,
      difficulty: userLevel <= 10 ? 'Rango E' : userLevel <= 20 ? 'Rango D' : 'Rango C',
      instructions: guide.steps,
      cortexAdvice: guide.cortexAdvice,
    };
  });
}
