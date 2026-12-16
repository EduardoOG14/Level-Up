export type RankKey = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export interface Rank {
  key: RankKey;
  name: string;
  label: string;
  minLevel: number;
  maxLevel: number;
  minXP: number;
  maxXP: number;
  color: string;
  emoji: string;
  description: string;
}

export const RANKS: Rank[] = [
  {
    key: 'E',
    name: 'E-Rank',
    label: 'Novato',
    minLevel: 1,
    maxLevel: 4,
    minXP: 0,
    maxXP: 4999,
    color: '#94A3B8',
    emoji: '🪨',
    description: 'El comienzo de todo. Cada gran leyenda empezó aquí.',
  },
  {
    key: 'D',
    name: 'D-Rank',
    label: 'Aprendiz',
    minLevel: 5,
    maxLevel: 7,
    minXP: 5000,
    maxXP: 13999,
    color: '#A8A29E',
    emoji: '🥉',
    description: 'Ya no eres un principiante. El camino apenas comienza.',
  },
  {
    key: 'C',
    name: 'C-Rank',
    label: 'Guerrero',
    minLevel: 8,
    maxLevel: 11,
    minXP: 14000,
    maxXP: 32999,
    color: '#CBD5E1',
    emoji: '🥈',
    description: 'Tu cuerpo se está forjando. La disciplina es tu arma.',
  },
  {
    key: 'B',
    name: 'B-Rank',
    label: 'Élite',
    minLevel: 12,
    maxLevel: 15,
    minXP: 33000,
    maxXP: 59999,
    color: '#00E5FF',
    emoji: '🥇',
    description: 'Pocos llegan aquí. Eres parte de la élite.',
  },
  {
    key: 'A',
    name: 'A-Rank',
    label: 'Maestro',
    minLevel: 16,
    maxLevel: 20,
    minXP: 60000,
    maxXP: 104999,
    color: '#8B5CF6',
    emoji: '💎',
    description: 'Tu maestría es evidente. Inspiras a los que te rodean.',
  },
  {
    key: 'S',
    name: 'S-Rank',
    label: 'Legendario',
    minLevel: 21,
    maxLevel: 25,
    minXP: 105000,
    maxXP: 162499,
    color: '#F59E0B',
    emoji: '🔥',
    description: 'Leyenda viviente. Tu nombre se conoce en el sistema.',
  },
  {
    key: 'SS',
    name: 'SS-Rank',
    label: 'Mítico',
    minLevel: 26,
    maxLevel: 31,
    minXP: 162500,
    maxXP: 247999,
    color: '#EF4444',
    emoji: '⚡',
    description: 'Mítico. Más allá de los límites humanos normales.',
  },
  {
    key: 'SSS',
    name: 'SSS-Rank',
    label: 'Trascendente',
    minLevel: 32,
    maxLevel: 100,
    minXP: 248000,
    maxXP: 999999,
    color: '#FBBF24',
    emoji: '👑',
    description: 'La cima absoluta. Trascendiste todos los límites.',
  },
];

export function getRankByXP(xp: number): Rank {
  return RANKS.slice().reverse().find((r) => xp >= r.minXP) || RANKS[0];
}

export function getRankByLevel(level: number): Rank {
  return RANKS.slice().reverse().find((r) => level >= r.minLevel) || RANKS[0];
}

export function getLevelByXP(xp: number): number {
  if (xp <= 0) return 1;
  // Progressive XP per level: level n requires n * 500 XP cumulative
  let totalXP = 0;
  for (let level = 1; level <= 100; level++) {
    totalXP += level * 500;
    if (xp < totalXP) return level;
  }
  return 100;
}

export function getXPForNextLevel(currentXP: number): { current: number; required: number; progress: number } {
  const currentLevel = getLevelByXP(currentXP);
  if (currentLevel >= 100) return { current: currentXP, required: currentXP, progress: 1 };
  
  let xpForCurrentLevel = 0;
  let xpForNextLevel = 0;
  let cumulative = 0;
  
  for (let l = 1; l <= 100; l++) {
    const prev = cumulative;
    cumulative += l * 500;
    if (l === currentLevel) xpForCurrentLevel = prev;
    if (l === currentLevel + 1) { xpForNextLevel = cumulative; break; }
  }
  
  const required = xpForNextLevel - xpForCurrentLevel;
  const current = currentXP - xpForCurrentLevel;
  return { current, required, progress: Math.min(current / required, 1) };
}
