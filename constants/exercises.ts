export type EquipmentType =
  | 'none'
  | 'dumbbells'
  | 'pullup_bar'
  | 'dip_station'
  | 'gym'
  | 'barbell'
  | 'resistance_band'
  | 'other';

export interface DatasetExercise {
  id: string;
  name: string;
  body_part: string;
  category: string;
  equipment: string;
  fitriseEquipment: EquipmentType;
  target: string;
  secondary_muscles: string[];
  steps: string[];
  gif_url: string;
  image: string;
  media_id: string;
  difficulty: string;
  rank: string;
  baseSets: number;
  baseReps: string;
  targetCount: number;
  xpReward: number;
  cdnGifUrl: string;
  rawGifUrl: string;
  thumbnailUrl: string;
}

export interface ExerciseGuide {
  id: string;
  name: string;
  imageKey: string;
  gifUrl: string;
  cdnGifUrl: string;
  rawGifUrl: string;
  thumbnailUrl: string;
  muscles: string[];
  sets: number;
  reps: string;
  targetCount: number;
  difficulty: string;
  requiredEquipment: EquipmentType;
  cadence: { down: number; hold: number; up: number };
  jointMetrics: { label: string; target: string }[];
  steps: string[];
  cortexAdvice: string;
  isKneeSafe?: boolean;
  isLowImpact?: boolean;
  orthopedicNote?: string;
  adaptedForJointSafety?: boolean;
}

export interface UserAdaptationProfile {
  fitnessLevel?: 'beginner' | 'intermediate' | 'advanced';
  level?: number;
  totalXP?: number;
  rank?: string;
  equipment?: string[];
  weight?: number;
  height?: number;
  kneeFriendly?: boolean;
}

// Carga completa de los 1,324 ejercicios con soporte offline y CDN
export const EXERCISES_DATASET: DatasetExercise[] = require('./exercises_dataset.json');

// Mapeos rápidos para indexación y búsqueda O(1)
export const EXERCISES_BY_ID = new Map<string, DatasetExercise>();
export const EXERCISES_BY_NAME = new Map<string, DatasetExercise>();

EXERCISES_DATASET.forEach((ex) => {
  EXERCISES_BY_ID.set(ex.id, ex);
  EXERCISES_BY_NAME.set(ex.name.toLowerCase().trim(), ex);
});

/**
 * Mapa de alias tácticos validados biomecánicamente.
 * Cada identificador apunta exactamente al ejercicio anatómico correcto y a su animación visual.
 */
export const ALIAS_MAP: Record<string, string> = {
  // Flexiones y Pectoral
  pushups: '0662', // push-up estándar
  pushups_assisted: '3211', // kneeling push-up (regresión 100% peso corporal en suelo)
  diamond: '0283', // diamond push-up (tríceps y pectoral esternal)
  bench_press: '0025', // barbell bench press (press de banca plano)
  dumbbell_bench_press: '0289', // dumbbell bench press (press con mancuernas en banca plana)

  // Sentadillas y Pierna (Sin impacto nocivo en rodillas)
  squats: '3119', // potty squat (sentadilla libre profunda controlada, sin saltos)
  squats_assisted: '3119', // potty squat controlada sin equipo externo
  jump_squat: '0514', // jump squat (solo para rango avanzado sin sobrepeso)
  goblet_squat: '1760', // dumbbell goblet squat (sentadilla goblet vertical)
  barbell_squat: '0043', // barbell full squat (sentadilla trasera con barra)
  box_squat: '0026', // barbell bench squat / box squat (óptima para rodillas seguras)
  lunges: '3470', // forward lunge (zancada hacia adelante)
  rear_lunge: '0381', // dumbbell rear lunge (zancada inversa - reduce cizallamiento en rótula)
  glute_bridge: '3013', // low glute bridge on floor (cadena posterior sin compresión patelar)
  glute_bridge_march: '3561', // glute bridge march (activación unilateral de glúteo sin impacto)

  // Espalda y Tirón
  pullups: '0652', // pull-up pronada
  pullups_assisted: '0017', // assisted pull-up (dominada asistida)
  lat_pulldown: '0150', // cable bar lateral pulldown (jalón al pecho en polea)
  dumbbell_row: '0292', // dumbbell one arm bent-over row (remo con mancuerna a una mano)
  deadlift: '0032', // barbell deadlift (peso muerto convencional con barra)

  // Brazos y Hombros
  curls: '0294', // dumbbell biceps curl (curl de bíceps con mancuerna)
  barbell_curl: '0031', // barbell curl (curl estricto con barra)
  dips: '0251', // chest dip (fondos en paralelas)
  dips_assisted: '2398', // close-grip push-up on knees (regresión de tríceps en suelo sin banco)
  tricep_extension: '0430', // dumbbell standing triceps extension (extensión de tríceps vertical)
  overhead_press: '0426', // dumbbell standing overhead press (press militar de hombros con mancuernas)
  pike: '3662', // pike-to-cobra push-up (press vertical en pica)

  // Core y Cardio Funcional
  plank: '0464', // front plank with twist (plancha frontal dinámica)
  plank_assisted: '3239', // kneeling plank tap shoulder (plancha de rodillas)
  climbers: '0630', // mountain climber (escaladores de montaña reales)
  burpees: '1160', // burpee estándar
  situps: '0001', // 3/4 sit-up
  air_bike: '0003', // air bike (bicicleta abdominal cruzada)

  // Protocolos de Recuperación, Flexibilidad y Descompresión
  stretch_chest: '1167', // dynamic chest stretch (apertura y descompresión de pecho y hombros)
  chest_decompression: '1167',
  chest_stretch: '1167',
  stretch_lats: '1346', // kneeling lat stretch (estiramiento de dorsales y columna en rodillas)
  lat_stretch: '1346',
  kneeling_lat_stretch: '1346',
  stretch_spine: '1363', // spine stretch (descompresión de columna vertebral)
  spine_decompression: '1363',
  spine_stretch: '1363',
  stretch_hamstring: '1585', // runners stretch (estiramiento de isquiotibiales en suelo sin equipo)
  hamstring_stretch: '1585',
  stretch_glutes: '1424', // seated glute stretch (estiramiento piriforme y glúteos sentado)
  glute_stretch: '1424',
  stretch_butterfly: '1494', // butterfly yoga pose (postura de mariposa y apertura pélvica)
  butterfly_stretch: '1494',
  butterfly_yoga: '1494',
  stretch_quads: '1512', // all fours squad stretch (movilidad articular de cuádriceps y cadera)
  quad_stretch: '1512',
  stretch_neck: '1403', // neck side stretch (descompresión cervical y trapecios)
  neck_stretch: '1403',
  stretch_triceps: '0817', // triceps stretch (estiramiento de tríceps)
  triceps_stretch: '0817',
  stretch_calves: '1377', // calf stretch with hands against wall (estiramiento de gemelos)
  calf_stretch: '1377',
  stretch_cobra: '1363', // spine stretch (descompresión vertebral segura)
  cobra_stretch: '1363',
  stretch_calm: '1346', // kneeling lat stretch (postura de calma neural y respiración)
  neural_calm: '1346',
};

/**
 * Ejercicios de Alto Impacto para rodillas (fuerzas de impacto reactivas al suelo o compresión patelar extrema)
 */
export const HIGH_IMPACT_KNEE_IDS = new Set<string>([
  '0514', // jump squat
  '0513', // jump squat v. 2
  '3543', // bodyweight drop jump squat
  '1160', // burpee
  '3582', // lunge with jump
  '1489', // sissy squat (compresión rotuliana extrema)
  '1759', // single leg pistol squat
  '1472', // forward jump
  '1473', // backward jump
  '0053', // barbell jump squat
  '0371', // dumbbell plyo squat
  '2798', // barbell squat jump step rear lunge
]);

/**
 * Sustituciones ortopédicas de bajo impacto clínicamente seguras
 */
export const KNEE_SAFE_REPLACEMENTS: Record<string, string> = {
  // Saltos y Burpees -> Reemplazos de cero impacto y 100% compatibles sin equipo
  '0514': '3119', // jump squat -> sentadilla libre controlada
  '0513': '3119', // jump squat v.2 -> sentadilla libre controlada
  '3543': '3119', // drop jump squat -> sentadilla libre controlada
  '1160': '3211', // burpee -> flexión en rodillas de bajo impacto
  '3582': '3561', // lunge jump -> puente de glúteos march (cero estrés rotuliano)
  '1489': '3119', // sissy squat -> sentadilla libre controlada
  '1759': '3119', // pistol squat -> sentadilla libre a dos piernas
  '1472': '3561', // forward jump -> puente de glúteos march
  '1473': '3561', // backward jump -> puente de glúteos march
  '0053': '0026', // barbell jump squat -> box squat con barra
  '0371': '0291', // dumbbell plyo squat -> dumbbell bench squat
  '2798': '0026', // barbell squat jump step -> sentadilla trasera controlada con barra
  // Alias directos
  burpees: '3211', // flexión controlada en rodillas
  jump_squat: '3119', // sentadilla libre controlada
  lunges: '3561', // puente de glúteos march (cero estrés patelar)
};

// Objeto de compatibilidad vacío para transicionar sin errores de importación
export const ROBOT_IMAGES: Record<string, any> = {};

// Proxy dinámico para compatibilidad hacia atrás con código que acceda a EXERCISE_GUIDES[key]
export const EXERCISE_GUIDES: Record<string, ExerciseGuide> = new Proxy({} as any, {
  get: (_, prop: string) => resolveExerciseGuide(prop),
});

// Fallback por defecto en caso de no coincidencia
const DEFAULT_FALLBACK_EXERCISE = EXERCISES_BY_ID.get('0662') || EXERCISES_DATASET[0];

/**
 * Traduce y formatea nombres técnicos al español para la interfaz de Cazador
 */
function formatExerciseTitle(name: string): string {
  if (!name) return 'Ejercicio Táctico';
  const clean = name.replace(/\(male\)|\(female\)/gi, '').trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Genera métricas de control articular basadas en el objetivo muscular y principios ortopédicos
 */
function getTargetMetrics(target: string): { label: string; target: string }[] {
  const t = (target || '').toLowerCase();
  if (t.includes('pectoral') || t.includes('chest') || t.includes('triceps')) {
    return [
      { label: 'Ángulo Codos', target: '45° neutro (salud hombro)' },
      { label: 'Retracción Escapular', target: '100% activa y deprimida' },
      { label: 'Alineación Torso', target: 'Columna en eje neutro' },
    ];
  }
  if (t.includes('quad') || t.includes('glute') || t.includes('leg') || t.includes('calves')) {
    return [
      { label: 'Ángulo Rodillas', target: '90° paralelo seguro' },
      { label: 'Valgo Rotuliano', target: '0° (rodilla alineada al 2º dedo)' },
      { label: 'Empuje Plantar', target: 'Trípode talón y metatarsos' },
    ];
  }
  if (t.includes('lat') || t.includes('back') || t.includes('spine') || t.includes('traps')) {
    return [
      { label: 'Depresión Escapular', target: 'Bloqueo dorsal previo' },
      { label: 'Curvatura Lumbar', target: 'Neutra (sin hiperextensión)' },
      { label: 'Recorrido', target: 'Rango concéntrico completo' },
    ];
  }
  if (t.includes('abs') || t.includes('waist') || t.includes('core')) {
    return [
      { label: 'Retroversión Pélvica', target: 'Glúteos y transverso activo' },
      { label: 'Presión Lumbar', target: '0% curvatura despegada' },
      { label: 'Respiración Diafragmática', target: 'Exhalar en compresión' },
    ];
  }
  return [
    { label: 'Cadencia Excéntrica', target: '3s descenso controlado' },
    { label: 'Rango de Movimiento', target: '100% seguro y sin rebote' },
    { label: 'Tensión Mecánica', target: 'Continua en fase activa' },
  ];
}

/**
 * Instrucciones clínicas CORTEX validadas por entrenador, nutriólogo y médico deportivo
 */
function getClinicalCortexAdvice(
  name: string,
  target: string,
  bodyPart: string,
  isKneeSafe: boolean = true
): string {
  const n = (name || '').toLowerCase();
  const t = (target || '').toLowerCase();
  const b = (bodyPart || '').toLowerCase();

  if (n.includes('squat') || n.includes('sentadilla') || b.includes('leg')) {
    if (!isKneeSafe) {
      return 'CORTEX Alerta Articular: Ejercicio balístico de alto impacto. Amortigua la caída cayendo suavemente sobre la puntera y flexionando de inmediato las rodillas en 90° sin dejar que colapsen hacia dentro.';
    }
    return 'CORTEX Biomecánica: Rodillas siempre alineadas con el segundo dedo del pie (evita valgo). Desciende empujando cadera atrás y sube empujando desde los talones. Inhala al bajar, exhala con fuerza al subir.';
  }

  if (n.includes('lunge') || n.includes('zancada')) {
    return 'CORTEX Biomecánica: Mantén el torso vertical y la tibia delantera casi perpendicular al suelo (90°). No permitas que la rodilla sobrepase bruscamente la punta del pie para proteger el ligamento patelofemoral.';
  }

  if (n.includes('push-up') || n.includes('flexi') || n.includes('bench') || t.includes('pectoral')) {
    return 'CORTEX Biomecánica: Codos en ángulo de 45° con respecto al torso (forma de flecha, no de T) para evitar pinzamiento subacromial. Mantén escápulas retraídas y glúteos contraídos. Inhala al bajar, exhala al empujar.';
  }

  if (n.includes('pull') || n.includes('row') || n.includes('remo') || b.includes('back')) {
    return 'CORTEX Biomecánica: Inicia la tracción bajando los hombros (depresión escapular) antes de doblar los codos. Mantén la columna lumbar neutra y exhala en el punto de máxima contracción dorsal.';
  }

  if (n.includes('plank') || n.includes('plancha') || t.includes('abs')) {
    return 'CORTEX Biomecánica: Activa retroversión pélvica ligera (apretar glúteos y meter ombligo hacia la columna). Evita hundir la zona lumbar. Respiración corta, constante y rítmica sin apneas.';
  }

  if (n.includes('burpee')) {
    return 'CORTEX Biomecánica: Apoya las manos firmes antes de llevar las piernas atrás. Al saltar adelante, aterriza con pie plano y talón para amortiguar el impacto en meniscos.';
  }

  return `CORTEX Directiva: Controla la cadencia excéntrica (3 segundos) para maximizar la tensión muscular. Inhala en la fase negativa y exhala al aplicar fuerza concéntrica.`;
}

/**
 * Resuelve cualquier identificador, nombre o búsqueda devolviendo la guía completa con su GIF
 */
export function resolveExerciseGuide(queryOrKey: string): ExerciseGuide {
  if (!queryOrKey) {
    return buildGuideFromDataset(DEFAULT_FALLBACK_EXERCISE);
  }

  const normalized = queryOrKey.toLowerCase().trim();

  // 1. Coincidencia por ID directo (ej: "0662")
  if (EXERCISES_BY_ID.has(normalized)) {
    return buildGuideFromDataset(EXERCISES_BY_ID.get(normalized)!);
  }

  // 2. Coincidencia por Alias Táctico (ej: "pushups", "squats", "bench_press")
  if (ALIAS_MAP[normalized] && EXERCISES_BY_ID.has(ALIAS_MAP[normalized])) {
    return buildGuideFromDataset(EXERCISES_BY_ID.get(ALIAS_MAP[normalized])!);
  }

  // 3. Coincidencia por Nombre Exacto
  if (EXERCISES_BY_NAME.has(normalized)) {
    return buildGuideFromDataset(EXERCISES_BY_NAME.get(normalized)!);
  }

  // 4. Búsqueda por Subcadena
  const matched = EXERCISES_DATASET.find((ex) => {
    const nameLow = ex.name.toLowerCase();
    return nameLow.includes(normalized) || normalized.includes(nameLow);
  });

  if (matched) {
    return buildGuideFromDataset(matched);
  }

  // 5. Fallback Contextual Inteligente: Previene absolutamente que estiramientos o sentadillas caigan en flexiones
  if (
    normalized.includes('stretch') ||
    normalized.includes('estira') ||
    normalized.includes('recupera') ||
    normalized.includes('descompre') ||
    normalized.includes('enfria') ||
    normalized.includes('calm') ||
    normalized.includes('yoga') ||
    normalized.includes('movilidad') ||
    normalized.includes('flexib') ||
    normalized.includes('relaj') ||
    normalized.includes('descanso')
  ) {
    if (
      normalized.includes('pierna') ||
      normalized.includes('leg') ||
      normalized.includes('isquio') ||
      normalized.includes('hamstring')
    ) {
      return buildGuideFromDataset(EXERCISES_BY_ID.get('1511') || DEFAULT_FALLBACK_EXERCISE);
    }
    if (
      normalized.includes('cuad') ||
      normalized.includes('quad') ||
      normalized.includes('femur')
    ) {
      return buildGuideFromDataset(EXERCISES_BY_ID.get('0613') || DEFAULT_FALLBACK_EXERCISE);
    }
    if (
      normalized.includes('espalda') ||
      normalized.includes('back') ||
      normalized.includes('dorsal') ||
      normalized.includes('columna') ||
      normalized.includes('spine')
    ) {
      return buildGuideFromDataset(EXERCISES_BY_ID.get('1346') || DEFAULT_FALLBACK_EXERCISE);
    }
    if (
      normalized.includes('cuello') ||
      normalized.includes('neck') ||
      normalized.includes('cervic')
    ) {
      return buildGuideFromDataset(EXERCISES_BY_ID.get('1403') || DEFAULT_FALLBACK_EXERCISE);
    }
    if (
      normalized.includes('cadera') ||
      normalized.includes('hip') ||
      normalized.includes('glute') ||
      normalized.includes('pelvi') ||
      normalized.includes('mariposa')
    ) {
      return buildGuideFromDataset(EXERCISES_BY_ID.get('1494') || DEFAULT_FALLBACK_EXERCISE);
    }
    if (
      normalized.includes('pecho') ||
      normalized.includes('chest') ||
      normalized.includes('hombro') ||
      normalized.includes('shoulder')
    ) {
      return buildGuideFromDataset(EXERCISES_BY_ID.get('1167') || DEFAULT_FALLBACK_EXERCISE);
    }
    return buildGuideFromDataset(EXERCISES_BY_ID.get('1167') || DEFAULT_FALLBACK_EXERCISE);
  }

  if (
    normalized.includes('squat') ||
    normalized.includes('sentadilla') ||
    normalized.includes('pierna') ||
    normalized.includes('leg')
  ) {
    return buildGuideFromDataset(EXERCISES_BY_ID.get('3119') || DEFAULT_FALLBACK_EXERCISE);
  }

  if (
    normalized.includes('pull') ||
    normalized.includes('espalda') ||
    normalized.includes('back') ||
    normalized.includes('remo') ||
    normalized.includes('row')
  ) {
    return buildGuideFromDataset(EXERCISES_BY_ID.get('3669') || DEFAULT_FALLBACK_EXERCISE);
  }

  if (
    normalized.includes('plank') ||
    normalized.includes('plancha') ||
    normalized.includes('core') ||
    normalized.includes('abs') ||
    normalized.includes('abdomen')
  ) {
    return buildGuideFromDataset(EXERCISES_BY_ID.get('0464') || DEFAULT_FALLBACK_EXERCISE);
  }

  // 6. Fallback seguro por defecto
  return buildGuideFromDataset(DEFAULT_FALLBACK_EXERCISE);
}

function buildGuideFromDataset(item: DatasetExercise): ExerciseGuide {
  const muscles = [item.target, ...(item.secondary_muscles || [])].map(
    (m) => m.charAt(0).toUpperCase() + m.slice(1)
  );

  const isHighImpact = HIGH_IMPACT_KNEE_IDS.has(item.id);
  const isKneeSafe = !isHighImpact;
  const isLowImpact =
    item.equipment === 'cable' ||
    item.fitriseEquipment === 'none' && !isHighImpact ||
    item.name.toLowerCase().includes('bridge') ||
    item.name.toLowerCase().includes('incline');

  const orthopedicNote = isKneeSafe
    ? 'Apto para articulaciones y sobrepeso: Cero cizallamiento en ligamento patelar.'
    : 'Alto impacto articular: Requiere buena masa muscular y técnica para amortiguar.';

  const rawThumb = (item.thumbnailUrl || '').replace(
    'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main',
    'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main'
  );

  return {
    id: item.id,
    name: formatExerciseTitle(item.name),
    imageKey: item.id,
    gifUrl: item.rawGifUrl || item.cdnGifUrl,
    cdnGifUrl: item.cdnGifUrl,
    rawGifUrl: item.rawGifUrl,
    thumbnailUrl: rawThumb,
    muscles,
    sets: item.baseSets || 3,
    reps: item.baseReps || '10 - 12 reps lentas',
    targetCount: item.targetCount || 10,
    difficulty: item.difficulty || 'Intermedio',
    requiredEquipment: item.fitriseEquipment,
    cadence: { down: 3, hold: 1, up: 2 },
    jointMetrics: getTargetMetrics(item.target),
    steps: item.steps && item.steps.length > 0 ? item.steps : [
      'Adopta la postura inicial asegurando la alineación corporal y curvatura lumbar neutra.',
      'Inicia la fase excéntrica inhalando de manera controlada durante 3 segundos.',
      'Mantén una breve pausa isométrica de 1 segundo en el punto de contracción.',
      'Regresa a la posición inicial exhalando con potencia y sin balanceo inercial.',
    ],
    cortexAdvice: getClinicalCortexAdvice(item.name, item.target, item.body_part, isKneeSafe),
    isKneeSafe,
    isLowImpact,
    orthopedicNote,
  };
}

/**
 * Búsqueda y filtrado dinámico en los 1,324 ejercicios
 */
export function searchExercises(
  query: string,
  filters?: { bodyPart?: string; equipment?: EquipmentType; onlyKneeSafe?: boolean }
): DatasetExercise[] {
  const q = (query || '').toLowerCase().trim();
  return EXERCISES_DATASET.filter((ex) => {
    if (filters?.onlyKneeSafe && HIGH_IMPACT_KNEE_IDS.has(ex.id)) {
      return false;
    }
    if (filters?.bodyPart && filters.bodyPart !== 'all' && ex.body_part !== filters.bodyPart) {
      return false;
    }
    if (filters?.equipment && filters.equipment !== 'other' && ex.fitriseEquipment !== filters.equipment) {
      return false;
    }
    if (!q) return true;
    return (
      ex.name.toLowerCase().includes(q) ||
      ex.target.toLowerCase().includes(q) ||
      ex.body_part.toLowerCase().includes(q) ||
      (ex.steps && ex.steps.some((s) => s.toLowerCase().includes(q)))
    );
  });
}

/**
 * Verifica si un ejercicio es compatible con el equipamiento disponible del usuario
 */
export function isExerciseAvailable(
  exerciseKeyOrId: string,
  userEquipment: string[]
): boolean {
  const normalizedEq = userEquipment && userEquipment.length > 0 ? userEquipment : ['none'];
  const guide = resolveExerciseGuide(exerciseKeyOrId);
  const eq = guide.requiredEquipment;

  if (eq === 'none') return true;
  if (normalizedEq.includes('gym')) return true;
  if (eq === 'dumbbells' && normalizedEq.includes('dumbbells')) return true;
  if (eq === 'barbell' && normalizedEq.includes('barbell')) return true;
  if (eq === 'resistance_band' && normalizedEq.includes('resistance_band')) return true;
  if (eq === 'pullup_bar' && normalizedEq.includes('pullup_bar')) return true;
  if (eq === 'dip_station' && normalizedEq.includes('dip_station')) return true;

  return false;
}

/**
 * Encuentra la alternativa más cercana 100% peso corporal (sin equipo)
 * Garantiza que para tren inferior NUNCA devuelva saltos lesivos y SIEMPRE sea equipo 'none'.
 */
export function getBodyweightAlternativeKey(
  exerciseKeyOrId: string,
  kneeFriendly: boolean = false
): string {
  const guide = resolveExerciseGuide(exerciseKeyOrId);
  const musclesText = guide.muscles.join(' ').toLowerCase();

  if (musclesText.includes('pectoral') || musclesText.includes('chest')) {
    return kneeFriendly ? '3211' : '0662'; // kneeling push-up o push-up estándar
  }
  if (musclesText.includes('tricep')) {
    return kneeFriendly ? '2398' : '0283'; // close-grip push-up (knees) o diamond push-up
  }
  if (musclesText.includes('bicep') || musclesText.includes('forearm')) {
    return '1769'; // bodyweight side lying biceps curl
  }
  if (musclesText.includes('delt') || musclesText.includes('shoulder') || musclesText.includes('hombro')) {
    return '3662'; // pike-to-cobra push-up
  }
  if (
    musclesText.includes('quad') ||
    musclesText.includes('glute') ||
    musclesText.includes('hamstring') ||
    musclesText.includes('calv') ||
    musclesText.includes('adductor') ||
    musclesText.includes('abductor') ||
    musclesText.includes('leg')
  ) {
    return kneeFriendly ? '3561' : '3119'; // glute bridge march o potty squat controlado
  }
  if (
    musclesText.includes('lat') ||
    musclesText.includes('back') ||
    musclesText.includes('trap') ||
    musclesText.includes('spine')
  ) {
    return '3669'; // standing archer (espalda en peso corporal 100% sin equipo)
  }
  if (musclesText.includes('abs') || musclesText.includes('waist')) {
    return kneeFriendly ? '3239' : '0464'; // kneeling plank tap shoulder o front plank with twist
  }
  return kneeFriendly ? '3211' : '0662';
}

/**
 * Encuentra un reemplazo garantizado dentro del equipamiento disponible del usuario.
 */
export function getCompatibleAlternativeKey(
  exerciseKeyOrId: string,
  userEquipment: string[] = ['none'],
  kneeFriendly: boolean = false
): string {
  const normalizedEq = userEquipment && userEquipment.length > 0 ? userEquipment : ['none'];
  if (isExerciseAvailable(exerciseKeyOrId, normalizedEq)) {
    return resolveExerciseGuide(exerciseKeyOrId).id;
  }

  const original = resolveExerciseGuide(exerciseKeyOrId);
  const target = (original.muscles[0] || '').toLowerCase();

  // Intentar primero emparejar con otro equipo disponible distinto de 'none' antes de caer a peso corporal
  const specificCandidates = EXERCISES_DATASET.filter((e) => {
    if (e.fitriseEquipment === 'none') return false;
    if (!isExerciseAvailable(e.id, normalizedEq)) return false;
    if (kneeFriendly && HIGH_IMPACT_KNEE_IDS.has(e.id)) return false;
    return target && (e.target.toLowerCase() === target || e.body_part?.toLowerCase() === target);
  });

  if (specificCandidates.length > 0) {
    return specificCandidates[0].id;
  }

  return getBodyweightAlternativeKey(exerciseKeyOrId, kneeFriendly);
}

/**
 * ADAPTADOR CLÍNICO INTEGRAL PARA EL CAZADOR:
 * Valida y adapta cada ejercicio del circuito según:
 * 1. Riesgo ortopédico y masa corporal (IMC >= 27.5 o peso >= 90kg o rodilla sensible) -> CERO IMPACTO EN RODILLAS
 * 2. Disponibilidad de equipamiento (gimnasio, mancuernas, peso corporal)
 * 3. Nivel de experiencia del cazador (Principiante / Intermedio / Avanzado)
 * 4. Nivel del Sistema CORTEX (user.level)
 */
export function adaptCircuitForUser<T extends {
  id?: string;
  name?: string;
  imageKey?: string;
  sets?: number;
  targetCount?: number;
  xpReward?: number;
  repsLabel?: string;
  muscles?: string[];
  restTimeSeconds?: number;
  isKneeSafe?: boolean;
  adaptedForJointSafety?: boolean;
}>(
  circuit: T[],
  userProfile?: UserAdaptationProfile
): T[] {
  const fitnessLevel = userProfile?.fitnessLevel || 'beginner';
  const appLevel = Math.max(userProfile?.level || 1, 1);
  const rawEquipment = userProfile?.equipment;
  const equipment = rawEquipment && rawEquipment.length > 0 ? rawEquipment : ['none'];
  const hasGym = equipment.includes('gym');
  const hasDumbbells = equipment.includes('dumbbells') || hasGym;
  const hasBarbell = equipment.includes('barbell') || hasGym;
  const hasPullupBar = equipment.includes('pullup_bar') || hasGym;
  const isPureBodyweight =
    !hasGym &&
    !equipment.includes('dumbbells') &&
    !equipment.includes('barbell') &&
    !equipment.includes('resistance_band') &&
    !equipment.includes('pullup_bar') &&
    !equipment.includes('dip_station');

  // Evaluación biométrica del cazador (Médico deportivo & Entrenador)
  const weight = userProfile?.weight || 70;
  const height = userProfile?.height || 175;
  const heightM = height / 100;
  const bmi = heightM > 0 ? weight / (heightM * heightM) : 22.8;

  const isHighWeight = weight >= 90;
  const isHighBMI = bmi >= 27.5;
  const isKneeSensitive =
    userProfile?.kneeFriendly === true ||
    isHighWeight ||
    isHighBMI ||
    fitnessLevel === 'beginner';

  return circuit.map((item) => {
    let exerciseKey = item.id || item.imageKey || '0662';
    let wasAdaptedForJointSafety = false;

    // 1. FILTRADO Y PROTECCIÓN ARTICULAR DE RODILLAS
    if (isKneeSensitive) {
      const currentId = ALIAS_MAP[exerciseKey] || exerciseKey;
      if (HIGH_IMPACT_KNEE_IDS.has(currentId) || exerciseKey === 'burpees' || exerciseKey === 'jump_squat') {
        const replacement = KNEE_SAFE_REPLACEMENTS[currentId] || KNEE_SAFE_REPLACEMENTS[exerciseKey] || '3132';
        exerciseKey = replacement;
        wasAdaptedForJointSafety = true;
      }
    }

    // 2. RESTRICCIÓN Y OPTIMIZACIÓN DE EQUIPAMIENTO
    if (isPureBodyweight) {
      if (!isExerciseAvailable(exerciseKey, ['none'])) {
        exerciseKey = getBodyweightAlternativeKey(exerciseKey, isKneeSensitive);
      }
    } else if (hasGym) {
      if (exerciseKey === 'pushups' || exerciseKey === '0662') exerciseKey = '0025'; // bench press
      else if (exerciseKey === 'pullups' || exerciseKey === '0652') exerciseKey = '0150'; // lat pulldown
      else if (exerciseKey === 'squats' && appLevel >= 5) exerciseKey = isKneeSensitive ? '0026' : '0043'; // box squat o full squat
      else if (exerciseKey === 'curls') exerciseKey = '0031'; // barbell curl
    } else {
      if (hasDumbbells) {
        if (exerciseKey === 'pushups' && appLevel >= 6) exerciseKey = '0289'; // dumbbell bench press
        else if (exerciseKey === 'squats') exerciseKey = isKneeSensitive ? '0291' : '1760'; // dumbbell bench squat o goblet squat
        else if (exerciseKey === 'curls') exerciseKey = '0294'; // dumbbell curl
      } else if (hasBarbell) {
        if (exerciseKey === 'squats' && appLevel >= 5) exerciseKey = isKneeSensitive ? '0026' : '0043';
        else if (exerciseKey === 'curls') exerciseKey = '0031';
      }
      if (!isExerciseAvailable(exerciseKey, equipment)) {
        exerciseKey = getCompatibleAlternativeKey(exerciseKey, equipment, isKneeSensitive);
      }
    }

    // 3. NIVEL DE EXPERIENCIA (Principiante / Intermedio / Avanzado) - Sin inyectar implementos no disponibles
    if (fitnessLevel === 'beginner') {
      if (exerciseKey === '0662') {
        exerciseKey = '3211'; // kneeling push-up (100% peso corporal)
      } else if (exerciseKey === '0025' && !hasGym && !hasBarbell) {
        exerciseKey = '3211';
      } else if (exerciseKey === '0514') {
        exerciseKey = '3119'; // potty squat controlada sin saltos
      } else if (exerciseKey === '3119' && isKneeSensitive) {
        exerciseKey = '3013'; // low glute bridge on floor (cero estrés patelar)
      } else if (exerciseKey === '0652') {
        if (hasGym) exerciseKey = '0017'; // assisted pull-up solo con máquina de gimnasio
        else if (hasPullupBar) exerciseKey = '0688'; // scapular pull-up en barra
        else exerciseKey = '3669'; // standing archer sin barra
      } else if (exerciseKey === '0464') {
        exerciseKey = '3239'; // kneeling plank
      }
    }

    // Garantía absoluta de disponibilidad final tras adaptaciones ortopédicas y de nivel
    if (!isExerciseAvailable(exerciseKey, equipment)) {
      exerciseKey = getCompatibleAlternativeKey(exerciseKey, equipment, isKneeSensitive);
    }

    const guide = resolveExerciseGuide(exerciseKey);

    // 4. DOSIFICACIÓN DE SERIES Y REPETICIONES
    let scaledSets = item.sets || guide.sets || 3;
    if (fitnessLevel === 'beginner') {
      scaledSets = Math.min(scaledSets, 3);
    } else if (appLevel >= 15) {
      scaledSets = Math.min(scaledSets + 1, 5);
    } else if (appLevel >= 8) {
      scaledSets = Math.min(scaledSets, 4);
    }

    const baseTarget = guide.targetCount || item.targetCount || 10;
    const isTimed = guide.name.toLowerCase().includes('plank') || guide.name.toLowerCase().includes('stretch');
    let scaledTarget = baseTarget;

    if (isTimed) {
      scaledTarget = Math.min(baseTarget + (appLevel - 1) * 3, 60);
    } else {
      const bonusReps = Math.min(Math.floor((appLevel - 1) / 3), 6);
      scaledTarget = baseTarget + bonusReps;
      if (fitnessLevel === 'beginner') {
        scaledTarget = Math.min(scaledTarget, 10);
      }
    }

    // 5. INTERVALOS DE RECUPERACIÓN CARDIOVASCULAR Y METABÓLICA
    let scaledRest = 20;
    if (fitnessLevel === 'beginner' || isKneeSensitive) {
      scaledRest = 35; // Mayor depuración de lactato y control de fatiga para evitar fallas técnicas
    } else if (appLevel >= 12) {
      scaledRest = 15;
    }

    const baseXP = item.xpReward || 35;
    const scaledXP = baseXP + Math.floor(appLevel * 1.5);

    const repsLabel = isTimed
      ? `${scaledTarget}s de tensión`
      : `${scaledTarget} reps lentas`;

    return {
      ...item,
      id: guide.id,
      name: guide.name,
      targetCount: scaledTarget,
      repsLabel,
      imageKey: guide.id,
      muscles: guide.muscles,
      sets: scaledSets,
      restTimeSeconds: scaledRest,
      xpReward: scaledXP,
      isKneeSafe: guide.isKneeSafe,
      adaptedForJointSafety: wasAdaptedForJointSafety || (guide.isKneeSafe && isKneeSensitive),
    };
  });
}

/**
 * Valida un circuito garantizando que no contenga ejercicios inaccesibles o incompatibles
 */
export function validateAndAdaptCircuit(
  circuit: any[],
  userEquipment: string[] = ['none'],
  kneeFriendly: boolean = false
): { adaptedCircuit: any[]; changedCount: number } {
  let changed = 0;
  const normalizedEq = userEquipment && userEquipment.length > 0 ? userEquipment : ['none'];

  const adaptedCircuit = circuit.map((item) => {
    let key = item.id || item.imageKey || '0662';
    const currentId = ALIAS_MAP[key] || key;
    if (kneeFriendly && (HIGH_IMPACT_KNEE_IDS.has(currentId) || key === 'burpees' || key === 'jump_squat' || key === 'lunges')) {
      key = KNEE_SAFE_REPLACEMENTS[currentId] || KNEE_SAFE_REPLACEMENTS[key] || '3119';
      changed++;
    }
    if (!isExerciseAvailable(key, normalizedEq)) {
      key = getCompatibleAlternativeKey(key, normalizedEq, kneeFriendly);
      changed++;
    }
    const guide = resolveExerciseGuide(key);
    return {
      ...item,
      id: guide.id,
      name: guide.name,
      imageKey: guide.id,
      muscles: guide.muscles,
      isKneeSafe: guide.isKneeSafe,
    };
  });

  return { adaptedCircuit, changedCount: changed };
}

const EQUIPMENT_LABELS: Record<string, string> = {
  none: 'Peso corporal',
  dumbbells: 'Mancuernas',
  barbell: 'Barra olímpica',
  resistance_band: 'Bandas elásticas',
  pullup_bar: 'Barra de dominadas',
  dip_station: 'Paralelas',
  gym: 'Gimnasio completo',
};

/**
 * Formatea en texto legible el equipamiento activo del cazador para UI y badges.
 */
export function formatEquipmentSummary(equipment?: string[]): string {
  const list = equipment && equipment.length > 0 ? equipment : ['none'];
  if (list.includes('gym')) return EQUIPMENT_LABELS.gym;
  return list.map((id) => EQUIPMENT_LABELS[id] || id).join(' • ');
}
