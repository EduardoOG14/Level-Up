import { CircuitExercise } from './plans';

export type BossImageSource = number | { uri: string };

export interface WeeklyBoss {
  id: string;
  name: string;
  title: string;
  emoji: string;
  color: string;
  lore: string;
  totalHP: number;
  xpReward: number;
  circuit: CircuitExercise[];
  imageUrl?: string;
  kanjiTitle?: string;
  rankBadge?: string;
}

export const BOSS_LOCAL_IMAGES: Record<string, number> = {
  boss_kasaka: require('../assets/bosses/boss_kasaka.jpg'),
  boss_cerberus: require('../assets/bosses/boss_cerberus.png'),
  boss_centipede: require('../assets/bosses/boss_centipede.png'),
  boss_igris: require('../assets/bosses/boss_igris.png'),
  boss_baruka: require('../assets/bosses/boss_baruka.png'),
  boss_metus: require('../assets/bosses/boss_metus.jpg'),
  boss_iron: require('../assets/bosses/boss_iron.png'),
  boss_kargalgan: require('../assets/bosses/boss_kargalgan.jpg'),
  boss_tusk: require('../assets/bosses/boss_tusk.png'),
  boss_vulcan: require('../assets/bosses/boss_vulcan.png'),
  boss_baran: require('../assets/bosses/boss_baran.png'),
  boss_queen_ant: require('../assets/bosses/boss_queen_ant.png'),
  boss_beru: require('../assets/bosses/boss_beru.png'),
  boss_goto_ryuji: require('../assets/bosses/boss_goto_ryuji.png'),
  boss_kamish: require('../assets/bosses/boss_kamish.jpg'),
  boss_sillad: require('../assets/bosses/boss_sillad.png'),
  boss_rakan: require('../assets/bosses/boss_rakan.png'),
  boss_yogumunt: require('../assets/bosses/boss_yogumunt.png'),
  boss_tarnak: require('../assets/bosses/boss_tarnak.png'),
  boss_bellion: require('../assets/bosses/boss_bellion.jpg'),
  boss_antares: require('../assets/bosses/boss_antares.png'),
  boss_shadow_monarch: require('../assets/bosses/boss_shadow_monarch.png'),
};

export function getBossImageSource(
  bossId?: string,
  fallbackUri?: string
): BossImageSource | undefined {
  if (bossId && BOSS_LOCAL_IMAGES[bossId]) {
    return BOSS_LOCAL_IMAGES[bossId];
  }
  return fallbackUri ? { uri: fallbackUri } : undefined;
}

export const WEEKLY_BOSSES: WeeklyBoss[] = [
  // =========================================================================
  // ESCALÓN 1: KASAKA DE COLMILLOS AZULES (RANGO D - INICIACIÓN)
  // =========================================================================
  {
    id: 'boss_kasaka',
    kanjiTitle: '青毒の巨蛇',
    rankBadge: 'RANGO D',
    name: 'Kasaka de Colmillos Azules',
    title: 'Gran Serpiente de la Mazmorra Subterránea',
    emoji: '🐍',
    color: '#10B981',
    lore: 'La bestia anfibia que desafía al Cazador en su primera incursión en solitario. Sus escamas de veneno exigen agilidad y cadencia constante.',
    totalHP: 600,
    xpReward: 250,
    circuit: [
      {
        id: 'pushups',
        name: 'Flexiones Tácticas de Evasión',
        targetCount: 12,
        repsLabel: '12 reps lentas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 50,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Carga Inicial',
        targetCount: 15,
        repsLabel: '15 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 50,
      },
      {
        id: 'climbers',
        name: 'Escaladores de Reacción Rápida',
        targetCount: 20,
        repsLabel: '20 reps explosivas',
        imageKey: 'climbers',
        muscles: ['Core', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 50,
      },
      {
        id: 'lunges',
        name: 'Zancadas de Paso Lateral',
        targetCount: 12,
        repsLabel: '12 reps alternadas',
        imageKey: 'lunges',
        muscles: ['Glúteos', 'Piernas'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 50,
      },
      {
        id: 'plank',
        name: 'Plancha de Firmeza Subterránea',
        targetCount: 10,
        repsLabel: '30s de tensión',
        imageKey: 'plank',
        muscles: ['Core abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 50,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 2: CERBERO, GUARDIÁN DEL INFRAMUNDO (RANGO D+ - CASTILLO)
  // =========================================================================
  {
    id: 'boss_cerberus',
    kanjiTitle: '地獄の門番',
    rankBadge: 'RANGO D+',
    name: 'Cerbero, Guardián del Inframundo',
    title: 'Sabueso de Tres Cabezas del Castillo Demoníaco',
    emoji: '🐺',
    color: '#EF4444',
    lore: 'Custodio implacable de los portones infernales. Su agresividad constante obliga a elevar el ritmo metabólico y sostener la guardia alta.',
    totalHP: 750,
    xpReward: 300,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees de Evasión del Fuego',
        targetCount: 10,
        repsLabel: '10 reps explosivas',
        imageKey: 'burpees',
        muscles: ['Cuerpo Completo', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 60,
      },
      {
        id: 'pushups',
        name: 'Flexiones de Resistencia al Calor',
        targetCount: 14,
        repsLabel: '14 reps lentas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 60,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Potencia Cuádriceps',
        targetCount: 16,
        repsLabel: '16 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 60,
      },
      {
        id: 'climbers',
        name: 'Escaladores de Huida Rápida',
        targetCount: 25,
        repsLabel: '25 reps activas',
        imageKey: 'climbers',
        muscles: ['Core', 'Flexores'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 60,
      },
      {
        id: 'plank',
        name: 'Plancha de Contención Infernal',
        targetCount: 10,
        repsLabel: '35s de tensión',
        imageKey: 'plank',
        muscles: ['Transverso Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 60,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 3: CIEMPÍES GIGANTE DEL PANTANO (RANGO C- - TOXINAS)
  // =========================================================================
  {
    id: 'boss_centipede',
    kanjiTitle: '毒沼の百足',
    rankBadge: 'RANGO C-',
    name: 'Ciempiés Gigante del Pantano Venenoso',
    title: 'Terror Acorazado de las Profundidades Ácidas',
    emoji: '🦂',
    color: '#EAB308',
    lore: 'Un monstruo blindado con decenas de apéndices afilados. Su caparazón requiere contracciones musculares explosivas para penetrar su defensa.',
    totalHP: 900,
    xpReward: 350,
    circuit: [
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Perforación Quítica',
        targetCount: 10,
        repsLabel: '10 reps estrictas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectoral Interno'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 70,
      },
      {
        id: 'squats',
        name: 'Sentadillas con Pausa Isométrica',
        targetCount: 18,
        repsLabel: '18 reps lentas',
        imageKey: 'squats',
        muscles: ['Piernas', 'Core'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 70,
      },
      {
        id: 'climbers',
        name: 'Escaladores de Asalto Ácido',
        targetCount: 30,
        repsLabel: '30 reps continuas',
        imageKey: 'climbers',
        muscles: ['Core', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 70,
      },
      {
        id: 'lunges',
        name: 'Zancadas Explosivas de Reacción',
        targetCount: 14,
        repsLabel: '14 reps alternadas',
        imageKey: 'lunges',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 70,
      },
      {
        id: 'plank',
        name: 'Plancha Inmune a Toxinas',
        targetCount: 10,
        repsLabel: '40s de estabilidad',
        imageKey: 'plank',
        muscles: ['Core completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 70,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 4: IGRIS, EL COMANDANTE CARMESÍ (RANGO C+ - MAZMORRA ROJA)
  // =========================================================================
  {
    id: 'boss_igris',
    kanjiTitle: '血赤の騎士',
    rankBadge: 'RANGO C+',
    name: 'Igris, el Comandante Carmesí',
    title: 'Caballero de Élite de la Mazmorra Roja',
    emoji: '⚔️',
    color: '#EF4444',
    lore: 'Un guardián implacable forjado en combate ancestral. Para drenar sus 1,000 puntos de armadura, debes ejecutar cada estación con control absoluto y empuje implacable.',
    totalHP: 1000,
    xpReward: 400,
    circuit: [
      {
        id: 'pushups',
        name: 'Flexiones Militares Tácticas',
        targetCount: 15,
        repsLabel: '15 reps lentas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps', 'Core'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 80,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Asalto',
        targetCount: 12,
        repsLabel: '12 reps lentas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectoral Interno'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 80,
      },
      {
        id: 'pike',
        name: 'Flexiones en Pica de Demolición',
        targetCount: 10,
        repsLabel: '10 reps estrictas',
        imageKey: 'pike',
        muscles: ['Deltoides', 'Trapecios'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 80,
      },
      {
        id: 'squats',
        name: 'Sentadillas Profundas de Acero',
        targetCount: 18,
        repsLabel: '18 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 80,
      },
      {
        id: 'burpees',
        name: 'Burpees Tácticos Finales',
        targetCount: 12,
        repsLabel: '12 reps explosivas',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 80,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 5: BARUKA, EL SEÑOR DE LA ESCARCHA (RANGO B- - NIEVE)
  // =========================================================================
  {
    id: 'boss_baruka',
    kanjiTitle: '白霜の君主',
    rankBadge: 'RANGO B-',
    name: 'Baruka, el Señor de la Escarcha',
    title: 'Monarca de los Elfos de Nieve',
    emoji: '❄️',
    color: '#00E5FF',
    lore: 'Veloz como una ventisca gélida. Exige resistencia anaeróbica extrema y agilidad pura para quebrar su escudo de hielo eterno.',
    totalHP: 1200,
    xpReward: 450,
    circuit: [
      {
        id: 'climbers',
        name: 'Escaladores Tácticos de Nieve',
        targetCount: 25,
        repsLabel: '25 reps controladas',
        imageKey: 'climbers',
        muscles: ['Core', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 90,
      },
      {
        id: 'lunges',
        name: 'Zancadas Tácticas de Agilidad',
        targetCount: 14,
        repsLabel: '14 reps por pierna',
        imageKey: 'lunges',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 90,
      },
      {
        id: 'pushups',
        name: 'Flexiones de Fuerza Rápida',
        targetCount: 15,
        repsLabel: '15 reps lentas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 90,
      },
      {
        id: 'squats',
        name: 'Sentadillas con Pausa Glacial',
        targetCount: 18,
        repsLabel: '18 reps lentas',
        imageKey: 'squats',
        muscles: ['Piernas', 'Core'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 90,
      },
      {
        id: 'plank',
        name: 'Plancha Isométrica Glacial',
        targetCount: 10,
        repsLabel: '45s de tensión',
        imageKey: 'plank',
        muscles: ['Core abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 90,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 6: METUS, EL NIGROMANTE DEL ABISMO (RANGO B - NO-MUERTOS)
  // =========================================================================
  {
    id: 'boss_metus',
    kanjiTitle: '死霊の魔導士',
    rankBadge: 'RANGO B',
    name: 'Metus, el Nigromante del Abismo',
    title: 'Hechicero del Castillo Demoníaco Piso 75',
    emoji: '💀',
    color: '#6366F1',
    lore: 'Comanda oleadas de espectros vengativos. Su magia sombría se nutre del cansancio del Cazador, obligándote a superar la barrera del ácido láctico.',
    totalHP: 1350,
    xpReward: 500,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees de Limpieza de Espectros',
        targetCount: 12,
        repsLabel: '12 reps explosivas',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 100,
      },
      {
        id: 'pike',
        name: 'Flexiones en Pica de Choque Etéreo',
        targetCount: 12,
        repsLabel: '12 reps estrictas',
        imageKey: 'pike',
        muscles: ['Deltoides', 'Trapecios'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 100,
      },
      {
        id: 'climbers',
        name: 'Escaladores de Rompimiento de Hechizo',
        targetCount: 30,
        repsLabel: '30 reps rápidas',
        imageKey: 'climbers',
        muscles: ['Core', 'Flexores'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 100,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Potencia Inmortal',
        targetCount: 20,
        repsLabel: '20 reps lentas',
        imageKey: 'squats',
        muscles: ['Piernas', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 100,
      },
      {
        id: 'plank',
        name: 'Plancha Selladora de Almas',
        targetCount: 10,
        repsLabel: '45s de tensión pura',
        imageKey: 'plank',
        muscles: ['Transverso Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 100,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 7: KIM CHUL DE HIERRO (RANGO B+ - PUERTA BLANCA)
  // =========================================================================
  {
    id: 'boss_iron',
    kanjiTitle: '鋼鉄の戦士',
    rankBadge: 'RANGO B+',
    name: 'Kim Chul de Hierro, el Guerrero Blindado',
    title: 'Guardián Sombra de la Puerta Blanca',
    emoji: '🛡️',
    color: '#94A3B8',
    lore: 'Un coloso acorazado dotado de un escudo masivo. Desafiarlo requiere tensión concéntrica máxima en hombros, pectorales y cadenas del core.',
    totalHP: 1500,
    xpReward: 550,
    circuit: [
      {
        id: 'pushups',
        name: 'Flexiones Militares Blindadas',
        targetCount: 18,
        repsLabel: '18 reps estrictas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 110,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Choque Frontal',
        targetCount: 14,
        repsLabel: '14 reps controladas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectoral Interno'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 110,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Carga Inamovible',
        targetCount: 22,
        repsLabel: '22 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 110,
      },
      {
        id: 'lunges',
        name: 'Zancadas Pesadas de Asalto',
        targetCount: 16,
        repsLabel: '16 reps alternadas',
        imageKey: 'lunges',
        muscles: ['Glúteos', 'Piernas'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 110,
      },
      {
        id: 'plank',
        name: 'Plancha de Fortaleza Titánica',
        targetCount: 10,
        repsLabel: '50s de tensión de hierro',
        imageKey: 'plank',
        muscles: ['Core abdominal completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 110,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 8: KARGALGAN, EL GRAN HECHICERO ORCO (RANGO A- - ALTOS ORCOS)
  // =========================================================================
  {
    id: 'boss_kargalgan',
    kanjiTitle: '大呪術師',
    rankBadge: 'RANGO A-',
    name: 'Kargalgan, el Gran Hechicero Orco',
    title: 'Sumo Chamán de los Altos Orcos',
    emoji: '🧙‍♂️',
    color: '#8B5CF6',
    lore: 'Líder supremo de los Altos Orcos. Protegido por una barrera arcana que solo colapsa ante la potencia de cadenas musculares compuestas y resistencia al ácido láctico.',
    totalHP: 1650,
    xpReward: 600,
    circuit: [
      {
        id: 'pushups',
        name: 'Flexiones de Ruptura Arcana',
        targetCount: 16,
        repsLabel: '16 reps estrictas',
        imageKey: 'pushups',
        muscles: ['Pecho', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 120,
      },
      {
        id: 'climbers',
        name: 'Escaladores Dinámicos de Asalto',
        targetCount: 30,
        repsLabel: '30 reps explosivas',
        imageKey: 'climbers',
        muscles: ['Core', 'Flexores'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 120,
      },
      {
        id: 'squats',
        name: 'Sentadillas Isométricas Profundas',
        targetCount: 20,
        repsLabel: '20 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 120,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Choque',
        targetCount: 12,
        repsLabel: '12 reps lentas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Core'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 120,
      },
      {
        id: 'plank',
        name: 'Plancha Blindada de Resistencia',
        targetCount: 10,
        repsLabel: '50s de tensión pura',
        imageKey: 'plank',
        muscles: ['Transverso Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 120,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 9: TUSK, EL COLOSO ALTO ORCO DE FUEGO (RANGO A - ORBE SAGRADO)
  // =========================================================================
  {
    id: 'boss_tusk',
    kanjiTitle: '紅蓮の巨像',
    rankBadge: 'RANGO A',
    name: 'Tusk, el Coloso Alto Orco de Fuego',
    title: 'Mago Chamán de la Canción de Protección',
    emoji: '🦣',
    color: '#F59E0B',
    lore: 'Un gigante hechicero capaz de convocar tormentas de meteoros y expandir su cuerpo hasta proporciones colosales con el Orbe de Avaricia.',
    totalHP: 1800,
    xpReward: 650,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees de Impacto Meteorítico',
        targetCount: 14,
        repsLabel: '14 reps explosivas',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 130,
      },
      {
        id: 'squats',
        name: 'Sentadillas del Coloso Rúnico',
        targetCount: 24,
        repsLabel: '24 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 130,
      },
      {
        id: 'pushups',
        name: 'Flexiones Explosivas de Onda Expansiva',
        targetCount: 18,
        repsLabel: '18 reps lentas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 130,
      },
      {
        id: 'climbers',
        name: 'Escaladores de Ignición Muscular',
        targetCount: 35,
        repsLabel: '35 reps continuas',
        imageKey: 'climbers',
        muscles: ['Core', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 130,
      },
      {
        id: 'plank',
        name: 'Plancha del Orbe de Fuego',
        targetCount: 10,
        repsLabel: '55s de tensión',
        imageKey: 'plank',
        muscles: ['Núcleo Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 130,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 10: VULCAN DE LA CODICIA (RANGO A+ - CASTILLO PISO 50)
  // =========================================================================
  {
    id: 'boss_vulcan',
    kanjiTitle: '強欲の悪魔',
    rankBadge: 'RANGO A+',
    name: 'Vulcan de la Codicia',
    title: 'Demonio Menor Supremo del Castillo',
    emoji: '👹',
    color: '#DC2626',
    lore: 'Un demonio descomunal dotado de un mazo aplastante. Su peso exige trabajo excéntrico y pliometría controlada de máxima calidad biomecánica.',
    totalHP: 1950,
    xpReward: 700,
    circuit: [
      {
        id: 'squats',
        name: 'Sentadillas de Resistencia al Mazo',
        targetCount: 24,
        repsLabel: '24 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 140,
      },
      {
        id: 'pike',
        name: 'Flexiones en Pica de Quiebre de Armadura',
        targetCount: 14,
        repsLabel: '14 reps estrictas',
        imageKey: 'pike',
        muscles: ['Deltoides', 'Trapecios'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 140,
      },
      {
        id: 'burpees',
        name: 'Burpees de Contención Sísmica',
        targetCount: 15,
        repsLabel: '15 reps a ritmo alto',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 140,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Perforación',
        targetCount: 15,
        repsLabel: '15 reps estrictas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectoral Interno'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 140,
      },
      {
        id: 'plank',
        name: 'Plancha de Trinchera Volcánica',
        targetCount: 10,
        repsLabel: '55s de tensión',
        imageKey: 'plank',
        muscles: ['Core abdominal completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 140,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 11: BARAN, EL MONARCA DE LAS LLAMAS BLANCAS (RANGO S- - PISO 100)
  // =========================================================================
  {
    id: 'boss_baran',
    kanjiTitle: '白炎の雷帝',
    rankBadge: 'RANGO S-',
    name: 'Baran, el Monarca de las Llamas Blancas',
    title: 'Soberano de los Demonios y Jinete del Wyvern Kaisel',
    emoji: '⚡',
    color: '#3B82F6',
    lore: 'El amo supremo del piso 100. Desata relámpagos infernales capaces de sobrecargar las neuronas del Cazador que no posea un bombeo circulatorio supremo.',
    totalHP: 2150,
    xpReward: 750,
    circuit: [
      {
        id: 'climbers',
        name: 'Escaladores de Velocidad del Rayo',
        targetCount: 40,
        repsLabel: '40 reps explosivas',
        imageKey: 'climbers',
        muscles: ['Core', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 150,
      },
      {
        id: 'pushups',
        name: 'Flexiones de Resistencia Eléctrica',
        targetCount: 20,
        repsLabel: '20 reps lentas y profundas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 150,
      },
      {
        id: 'burpees',
        name: 'Burpees de Salto sobre Kaisel',
        targetCount: 15,
        repsLabel: '15 reps continuas',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 150,
      },
      {
        id: 'squats',
        name: 'Sentadillas Isométricas del Trono',
        targetCount: 25,
        repsLabel: '25 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 150,
      },
      {
        id: 'plank',
        name: 'Plancha del Núcleo del Relámpago',
        targetCount: 10,
        repsLabel: '60s de tensión absoluta',
        imageKey: 'plank',
        muscles: ['Core completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 150,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 12: REINA HORMIGA DE LA ISLA JEJU (RANGO S - ENJAMBRE)
  // =========================================================================
  {
    id: 'boss_queen_ant',
    kanjiTitle: '蟻の女王',
    rankBadge: 'RANGO S',
    name: 'Reina Hormiga de la Isla Jeju',
    title: 'Matriarca del Enjambre Devorador',
    emoji: '🐜',
    color: '#84CC16',
    lore: 'El centro vital de la pesadilla que devastó una nación entera. Derrotar a su guardia real exige un desgaste muscular y aeróbico de élite mundial.',
    totalHP: 2350,
    xpReward: 800,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees del Asalto al Hormiguero',
        targetCount: 16,
        repsLabel: '16 reps a máxima potencia',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 160,
      },
      {
        id: 'lunges',
        name: 'Zancadas Rápidas de Evasión Quítica',
        targetCount: 18,
        repsLabel: '18 reps alternadas',
        imageKey: 'lunges',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 160,
      },
      {
        id: 'pushups',
        name: 'Flexiones de Penetración de Caparazón',
        targetCount: 20,
        repsLabel: '20 reps lentas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 160,
      },
      {
        id: 'climbers',
        name: 'Escaladores de Evasión del Enjambre',
        targetCount: 40,
        repsLabel: '40 reps continuas',
        imageKey: 'climbers',
        muscles: ['Core', 'Flexores'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 160,
      },
      {
        id: 'plank',
        name: 'Plancha Blindada de la Cámara Real',
        targetCount: 10,
        repsLabel: '60s de tensión constante',
        imageKey: 'plank',
        muscles: ['Núcleo Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 160,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 13: BERU, EL REY HORMIGA DEPREDADOR (RANGO S+ - DEPREDADOR)
  // =========================================================================
  {
    id: 'boss_beru',
    kanjiTitle: '捕食の王',
    rankBadge: 'RANGO S+',
    name: 'Beru, el Rey Hormiga Depredador',
    title: 'Monarca de la Isla Jeju',
    emoji: '👑',
    color: '#F59E0B',
    lore: 'El ápice de la evolución biológica y depredador insaciable. Su velocidad supersónica y letalidad demandan fuerza explosiva, control excéntrico y temple inquebrantable.',
    totalHP: 2600,
    xpReward: 850,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees de Evasión Supersónica',
        targetCount: 15,
        repsLabel: '15 reps a máxima cadencia',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 170,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Perforación',
        targetCount: 15,
        repsLabel: '15 reps lentas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectorales'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 170,
      },
      {
        id: 'lunges',
        name: 'Zancadas Tácticas de Combate',
        targetCount: 16,
        repsLabel: '16 reps alternadas',
        imageKey: 'lunges',
        muscles: ['Glúteos', 'Cuádriceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 170,
      },
      {
        id: 'climbers',
        name: 'Escaladores de Máxima Potencia',
        targetCount: 35,
        repsLabel: '35 reps continuas',
        imageKey: 'climbers',
        muscles: ['Core', 'Hombros'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 170,
      },
      {
        id: 'plank',
        name: 'Plancha Inquebrantable de Acero',
        targetCount: 10,
        repsLabel: '60s de respiración constante',
        imageKey: 'plank',
        muscles: ['Core completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 170,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 14: GOTO RYUJI, LA ESPADA FANTASMA (RANGO NACIONAL - FILO)
  // =========================================================================
  {
    id: 'boss_goto_ryuji',
    kanjiTitle: '抜刀の鬼神',
    rankBadge: 'RANGO NACIONAL',
    name: 'Goto Ryuji, la Espada Fantasma Imperial',
    title: 'Cazador Más Poderoso del Draw Sword Guild',
    emoji: '🗡️',
    color: '#0284C7',
    lore: 'El espadachín cumbre cuya técnica roza la velocidad del sonido. Para esquivar sus tajos invisibles necesitas reflejos musculares y core abdominal de titanio.',
    totalHP: 2850,
    xpReward: 900,
    circuit: [
      {
        id: 'diamond',
        name: 'Flexiones Diamante del Filo Invisible',
        targetCount: 16,
        repsLabel: '16 reps lentas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectoral Interno'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 180,
      },
      {
        id: 'climbers',
        name: 'Escaladores de Desplazamiento Fantasma',
        targetCount: 42,
        repsLabel: '42 reps explosivas',
        imageKey: 'climbers',
        muscles: ['Core', 'Flexores'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 180,
      },
      {
        id: 'lunges',
        name: 'Zancadas de Estocada Cortante',
        targetCount: 18,
        repsLabel: '18 reps alternadas',
        imageKey: 'lunges',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 180,
      },
      {
        id: 'pushups',
        name: 'Flexiones de Bloqueo de Katana',
        targetCount: 22,
        repsLabel: '22 reps profundas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 180,
      },
      {
        id: 'plank',
        name: 'Plancha de Concentración Absoluta',
        targetCount: 10,
        repsLabel: '65s de tensión',
        imageKey: 'plank',
        muscles: ['Transverso Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 180,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 15: KAMISH, LA CALAMIDAD ALADA (RANGO CATÁSTROFE - DRAGÓN)
  // =========================================================================
  {
    id: 'boss_kamish',
    kanjiTitle: '破滅の竜王',
    rankBadge: 'CATÁSTROFE',
    name: 'Kamish, la Mayor Calamidad de la Humanidad',
    title: 'El Dragón Rúnico de la Primera Puerta S',
    emoji: '🐲',
    color: '#B45309',
    lore: 'El dragón colosal cuyo rugido sacudió la Tierra. Su aliento derriba montañas y demanda una capacidad torácica y neuromuscular inquebrantable.',
    totalHP: 3100,
    xpReward: 950,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees de Evasión del Aliento Dracónico',
        targetCount: 18,
        repsLabel: '18 reps explosivas',
        imageKey: 'burpees',
        muscles: ['Cuerpo Completo', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 190,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Anclaje a Tierra',
        targetCount: 26,
        repsLabel: '26 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 190,
      },
      {
        id: 'pike',
        name: 'Flexiones en Pica de Asalto a las Alas',
        targetCount: 16,
        repsLabel: '16 reps estrictas',
        imageKey: 'pike',
        muscles: ['Deltoides', 'Trapecios'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 190,
      },
      {
        id: 'pushups',
        name: 'Flexiones Militares de Furia Ancestral',
        targetCount: 22,
        repsLabel: '22 reps lentas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 190,
      },
      {
        id: 'plank',
        name: 'Plancha de Resistencia a la Tormenta Rúnica',
        targetCount: 10,
        repsLabel: '70s de tensión férrea',
        imageKey: 'plank',
        muscles: ['Core abdominal completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 190,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 16: SILLAD, EL MONARCA DE LA ESCARCHA (NIVEL MONARCA - FRÍO)
  // =========================================================================
  {
    id: 'boss_sillad',
    kanjiTitle: '白雪の君主',
    rankBadge: 'MONARCA',
    name: 'Sillad, el Monarca de la Escarcha',
    title: 'Gobernante del Frío Eterno y las Nieves Blancas',
    emoji: '🌨️',
    color: '#38BDF8',
    lore: 'Uno de los nueve Monarcas primordiales. Puede congelar el flujo sanguíneo y detener el corazón con una sola mirada. Exige bombeo circulatorio sin pausas.',
    totalHP: 3400,
    xpReward: 1000,
    circuit: [
      {
        id: 'climbers',
        name: 'Escaladores de Ruptura del Cero Absoluto',
        targetCount: 45,
        repsLabel: '45 reps continuas',
        imageKey: 'climbers',
        muscles: ['Core', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 200,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Calor Metabólico Profundo',
        targetCount: 28,
        repsLabel: '28 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 200,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Quiebre Glacial',
        targetCount: 18,
        repsLabel: '18 reps lentas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectoral Interno'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 200,
      },
      {
        id: 'burpees',
        name: 'Burpees de Explosión Térmica',
        targetCount: 18,
        repsLabel: '18 reps explosivas',
        imageKey: 'burpees',
        muscles: ['Cuerpo Completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 200,
      },
      {
        id: 'plank',
        name: 'Plancha Inmune a la Ventisca Eterna',
        targetCount: 10,
        repsLabel: '75s de tensión',
        imageKey: 'plank',
        muscles: ['Transverso Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 200,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 17: RAKAN, EL MONARCA DE LAS BESTIAS (NIVEL MONARCA - BESTIAL)
  // =========================================================================
  {
    id: 'boss_rakan',
    kanjiTitle: '百獣の王',
    rankBadge: 'MONARCA',
    name: 'Rakan, el Monarca de las Bestias',
    title: 'Rey de los Colmillos Blancos y la Ferocidad Primitiva',
    emoji: '🐺',
    color: '#8B5CF6',
    lore: 'El instinto salvaje personificado. Caza con velocidad hipersónica y desgarra la armadura muscular con garras que atraviesan dimensiones.',
    totalHP: 3700,
    xpReward: 1100,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees del Asalto Bestial Primitivo',
        targetCount: 20,
        repsLabel: '20 reps a ritmo feroz',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 220,
      },
      {
        id: 'lunges',
        name: 'Zancadas Tácticas de Caza Nocturna',
        targetCount: 20,
        repsLabel: '20 reps alternadas',
        imageKey: 'lunges',
        muscles: ['Glúteos', 'Cuádriceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 220,
      },
      {
        id: 'pushups',
        name: 'Flexiones de Resistencia al Mordisco Feroz',
        targetCount: 24,
        repsLabel: '24 reps profundas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 220,
      },
      {
        id: 'climbers',
        name: 'Escaladores a Máxima Cadencia de Manada',
        targetCount: 45,
        repsLabel: '45 reps explosivas',
        imageKey: 'climbers',
        muscles: ['Core', 'Flexores'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 220,
      },
      {
        id: 'plank',
        name: 'Plancha de Dominio de la Bestia',
        targetCount: 10,
        repsLabel: '75s de tensión salvaje',
        imageKey: 'plank',
        muscles: ['Core abdominal completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 220,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 18: YOGUMUNT, EL MONARCA ESPECTRAL (NIVEL MONARCA - ILUSIÓN)
  // =========================================================================
  {
    id: 'boss_yogumunt',
    kanjiTitle: '変容の君主',
    rankBadge: 'MONARCA',
    name: 'Yogumunt, el Monarca Espectral',
    title: 'Soberano de las Ilusiones y la Transfiguración',
    emoji: '👁️',
    color: '#14B8A6',
    lore: 'Maestro de la distorsión mental y la energía demoníaca. Corrompe las articulaciones y nubla el sentido del equilibrio, demandando propiocepción intachable.',
    totalHP: 4000,
    xpReward: 1200,
    circuit: [
      {
        id: 'pike',
        name: 'Flexiones en Pica de Enfoque Trascendental',
        targetCount: 18,
        repsLabel: '18 reps estrictas',
        imageKey: 'pike',
        muscles: ['Deltoides', 'Trapecios'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 240,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Ruptura de Espejismos',
        targetCount: 18,
        repsLabel: '18 reps lentas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Core'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 240,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Estabilidad Propioceptiva',
        targetCount: 28,
        repsLabel: '28 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 240,
      },
      {
        id: 'burpees',
        name: 'Burpees de Purificación del Caos',
        targetCount: 18,
        repsLabel: '18 reps continuas',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 240,
      },
      {
        id: 'plank',
        name: 'Plancha de Barrera Mental Infranqueable',
        targetCount: 10,
        repsLabel: '80s de tensión férrea',
        imageKey: 'plank',
        muscles: ['Transverso Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 240,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 19: TARNAK, EL MONARCA DE HIERRO (NIVEL MONARCA - TITÁN)
  // =========================================================================
  {
    id: 'boss_tarnak',
    kanjiTitle: '鉄躯の君主',
    rankBadge: 'MONARCA',
    name: 'Tarnak, el Monarca de Hierro',
    title: 'Coloso Indestructible de la Densidad Infinita',
    emoji: '🪨',
    color: '#78716C',
    lore: 'Un titán forjado en el núcleo de estrellas muertas. Cada choque contra su cuerpo rebota como contra un asteroide. Requiere potencia biomecánica pura de cuerpo entero.',
    totalHP: 4300,
    xpReward: 1300,
    circuit: [
      {
        id: 'pushups',
        name: 'Flexiones de Carga Gravitatoria Pesada',
        targetCount: 26,
        repsLabel: '26 reps lentas y profundas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 260,
      },
      {
        id: 'squats',
        name: 'Sentadillas Profundas de Núcleo Telúrico',
        targetCount: 30,
        repsLabel: '30 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 260,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Alta Densidad',
        targetCount: 20,
        repsLabel: '20 reps estrictas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectoral Interno'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 260,
      },
      {
        id: 'burpees',
        name: 'Burpees de Choque Sísmico Titán',
        targetCount: 20,
        repsLabel: '20 reps explosivas',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 260,
      },
      {
        id: 'plank',
        name: 'Plancha del Bastión de Hierro',
        targetCount: 10,
        repsLabel: '80s de tensión indestructible',
        imageKey: 'plank',
        muscles: ['Core abdominal completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 260,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 20: BELLION, GRAN MARISCAL DE LAS SOMBRAS (NIVEL MARISCAL)
  // =========================================================================
  {
    id: 'boss_bellion',
    kanjiTitle: '影の総軍団長',
    rankBadge: 'GRAN MARISCAL',
    name: 'Bellion, Gran Mariscal de las Sombras',
    title: 'Primer Siervo Nacido del Árbol del Mundo',
    emoji: '🪓',
    color: '#4F46E5',
    lore: 'El comandante de alas colosales que lideró las legiones del Monarca original. Su espada ciempiés segmentada azota con una fuerza que parte cordilleras completas.',
    totalHP: 4700,
    xpReward: 1450,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees de Asalto del Gran Mariscal',
        targetCount: 22,
        repsLabel: '22 reps a máxima potencia',
        imageKey: 'burpees',
        muscles: ['Cuerpo Completo', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 290,
      },
      {
        id: 'pushups',
        name: 'Flexiones Militares del Ejército de Sombras',
        targetCount: 26,
        repsLabel: '26 reps lentas y profundas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 290,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Potencia del Árbol Sagrado',
        targetCount: 32,
        repsLabel: '32 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 290,
      },
      {
        id: 'pike',
        name: 'Flexiones en Pica del Vuelo de Bellion',
        targetCount: 20,
        repsLabel: '20 reps estrictas',
        imageKey: 'pike',
        muscles: ['Deltoides', 'Trapecios'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 290,
      },
      {
        id: 'plank',
        name: 'Plancha de Lealtad Eterna a las Sombras',
        targetCount: 10,
        repsLabel: '85s de tensión absoluta',
        imageKey: 'plank',
        muscles: ['Núcleo Abdominal'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 290,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 21: ANTARES, EL MONARCA DE LA DESTRUCCIÓN (MONARCA SUPREMO)
  // =========================================================================
  {
    id: 'boss_antares',
    kanjiTitle: '破滅の君主',
    rankBadge: 'MONARCA SUPREMO',
    name: 'Antares, el Monarca de la Destrucción',
    title: 'Rey de los Dragones del Caos y Fin del Mundo',
    emoji: '🐉',
    color: '#DC2626',
    lore: 'El adversario definitivo del multiverso. Su aliento de dragón incinera la debilidad biológica. Solo un Cazador que haya conquistado los 20 escalones previos puede mirar sus ojos y sobrevivir.',
    totalHP: 5200,
    xpReward: 1750,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees del Colapso Ígneo Universal',
        targetCount: 22,
        repsLabel: '22 reps explosivas',
        imageKey: 'burpees',
        muscles: ['Cuerpo Completo', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 350,
      },
      {
        id: 'pushups',
        name: 'Flexiones Militares de Dragón Primordial',
        targetCount: 28,
        repsLabel: '28 reps lentas y profundas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 350,
      },
      {
        id: 'squats',
        name: 'Sentadillas de Carga Titánica del Caos',
        targetCount: 32,
        repsLabel: '32 reps lentas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 350,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante de Lava Líquida',
        targetCount: 22,
        repsLabel: '22 reps estrictas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Pectoral Interno'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 350,
      },
      {
        id: 'plank',
        name: 'Plancha Sagrada del Monarca Supremo',
        targetCount: 10,
        repsLabel: '90s de tensión absoluta',
        imageKey: 'plank',
        muscles: ['Núcleo Abdominal Completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 350,
      },
    ],
  },

  // =========================================================================
  // ESCALÓN 22: EL MONARCA DE LAS SOMBRAS (NIVEL TRASCENDENTE FINAL)
  // =========================================================================
  {
    id: 'boss_shadow_monarch',
    kanjiTitle: '影の君主',
    rankBadge: 'TRASCENDENTE',
    name: 'El Monarca de las Sombras',
    title: 'Gobernante de la Muerte Eterna y la Cúspide del Sistema',
    emoji: '🌌',
    color: '#9333EA',
    lore: 'El reflejo final de tu propio poder trascendido. Lideras un ejército de sombras infinito. Vencer este escalón consagra tu estatus de deidad viviente del Sistema CORTEX.',
    totalHP: 6000,
    xpReward: 2500,
    circuit: [
      {
        id: 'burpees',
        name: 'Burpees del Despertar de la Muerte Eterna',
        targetCount: 25,
        repsLabel: '25 reps a máxima potencia',
        imageKey: 'burpees',
        muscles: ['Full Body', 'Cardio'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 500,
      },
      {
        id: 'pushups',
        name: 'Flexiones de la Extracción de Sombras',
        targetCount: 30,
        repsLabel: '30 reps lentas y profundas',
        imageKey: 'pushups',
        muscles: ['Pectorales', 'Tríceps'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 500,
      },
      {
        id: 'squats',
        name: 'Sentadillas del Trono del Gobernante',
        targetCount: 35,
        repsLabel: '35 reps estrictas',
        imageKey: 'squats',
        muscles: ['Cuádriceps', 'Glúteos'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 500,
      },
      {
        id: 'diamond',
        name: 'Flexiones Diamante del Eclipse Dimensional',
        targetCount: 24,
        repsLabel: '24 reps estrictas',
        imageKey: 'diamond',
        muscles: ['Tríceps', 'Core'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 500,
      },
      {
        id: 'plank',
        name: 'Plancha Absoluta de la Eternidad',
        targetCount: 10,
        repsLabel: '90s de tensión cósmica',
        imageKey: 'plank',
        muscles: ['Core completo'],
        sets: 3,
        restTimeSeconds: 20,
        xpReward: 500,
      },
    ],
  },
];

export function getBossById(id: string): WeeklyBoss | undefined {
  return WEEKLY_BOSSES.find((b) => b.id === id);
}

/**
 * Resuelve el jefe activo según la escalera de progresión del usuario.
 * El jefe NUNCA cambia hasta que el usuario lo haya derrotado.
 */
export function getActiveBossForUser(defeatedBossIds: string[] = []): WeeklyBoss {
  const pendingBoss = WEEKLY_BOSSES.find((b) => !defeatedBossIds.includes(b.id));
  return pendingBoss || WEEKLY_BOSSES[WEEKLY_BOSSES.length - 1];
}

/**
 * Resuelve el jefe actual (por defecto Kasaka o el primer jefe pendiente no derrotado)
 */
export function getCurrentWeeklyBoss(defeatedBossIds: string[] = []): WeeklyBoss {
  return getActiveBossForUser(defeatedBossIds);
}

export function isBossRaidAvailable(now: Date = new Date()): boolean {
  const day = now.getDay();
  return day === 0 || day === 6; // 0 = Domingo, 6 = Sábado
}

export interface BossCountdown {
  isAvailable: boolean;
  label: string;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
}

export function getBossCountdown(now: Date = new Date()): BossCountdown {
  const day = now.getDay();
  const isAvailable = day === 0 || day === 6;

  if (isAvailable) {
    // Cuenta regresiva hasta el cierre del portal: Domingo 23:59:59
    const daysUntilSundayEnd = day === 6 ? 1 : 0;
    const sundayEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + daysUntilSundayEnd,
      23,
      59,
      59,
      999
    );
    const diff = Math.max(0, sundayEnd.getTime() - now.getTime());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    const formatted = days > 0
      ? `${days}d ${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m`
      : `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;

    return {
      isAvailable: true,
      label: 'Tiempo restante para el cierre del Portal',
      days,
      hours,
      minutes,
      seconds,
      formatted,
    };
  } else {
    // Cuenta regresiva hasta el próximo Sábado 00:00:00 (Lunes a Viernes)
    const daysUntilSaturday = 6 - day;
    const saturdayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + daysUntilSaturday,
      0,
      0,
      0,
      0
    );
    const diff = Math.max(0, saturdayStart.getTime() - now.getTime());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    const formatted = days > 0
      ? `${days}d ${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m`
      : `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;

    return {
      isAvailable: false,
      label: 'Tiempo restante para combatir contra el jefe',
      days,
      hours,
      minutes,
      seconds,
      formatted,
    };
  }
}

export function getCurrentWeekKey(now: Date = new Date()): string {
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekNumber = Math.ceil(
    ((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
  );
  return `${now.getFullYear()}-W${weekNumber}`;
}
