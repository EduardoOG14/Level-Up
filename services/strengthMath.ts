/**
 * UTILIDADES DE FUERZA, 1RM ESTIMADO, DISCOS OLÍMPICOS Y VOLUMEN (CORTEX)
 * Funciones puras y deterministas para progresión real de cargas y calentamiento.
 */

export const STANDARD_PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25] as const;

export interface PlateVisualMeta {
  weightKg: number;
  color: string;
  textColor: string;
  heightRatio: number; // 0.35 - 1.0 proporcional al diámetro olímpico
  thicknessPx: number;
}

export const PLATE_VISUALS: Record<number, PlateVisualMeta> = {
  25: { weightKg: 25, color: '#EF4444', textColor: '#FFFFFF', heightRatio: 1.0, thicknessPx: 14 },
  20: { weightKg: 20, color: '#3B82F6', textColor: '#FFFFFF', heightRatio: 0.94, thicknessPx: 13 },
  15: { weightKg: 15, color: '#F59E0B', textColor: '#040711', heightRatio: 0.84, thicknessPx: 11 },
  10: { weightKg: 10, color: '#10B981', textColor: '#040711', heightRatio: 0.72, thicknessPx: 10 },
  5: { weightKg: 5, color: '#F8FAFC', textColor: '#040711', heightRatio: 0.56, thicknessPx: 9 },
  2.5: { weightKg: 2.5, color: '#94A3B8', textColor: '#040711', heightRatio: 0.45, thicknessPx: 8 },
  1.25: { weightKg: 1.25, color: '#00E5FF', textColor: '#040711', heightRatio: 0.36, thicknessPx: 7 },
};

export interface PlateBreakdown {
  targetKg: number;
  barKg: number;
  perSide: number[];
  achievableTotalKg: number;
  leftoverPerSide: number;
  isBarOnly: boolean;
}

export interface WarmupSetRecommendation {
  step: number;
  percentLabel: string;
  weightKg: number;
  reps: number;
  perSide: number[];
}

export interface MinimalSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  timestamp?: number;
  completed?: boolean;
}

export interface MinimalExerciseHistoryRecord {
  exerciseId: string;
  exerciseName?: string;
  lastWeightKg: number;
  lastReps: number;
  bestWeightKg: number;
  bestReps: number;
  history: {
    date: string; // YYYY-MM-DD
    sets: MinimalSetLog[];
  }[];
}

export interface StrengthSessionPoint {
  date: string;
  dateShort: string;
  bestWeightKg: number;
  bestRepsForMaxWeight: number;
  totalVolumeKg: number;
  totalReps: number;
  estimated1RM: number;
  setsCount: number;
}

export interface ExerciseStrengthSummary {
  exerciseId: string;
  exerciseName: string;
  sessionsCount: number;
  bestWeightKg: number;
  best1RM: number;
  latestVolumeKg: number;
  latest1RM: number;
  delta1RMPercent: number | null;
  deltaVolumePercent: number | null;
  hasWeightData: boolean;
  series: StrengthSessionPoint[];
}

export interface GlobalSessionPoint {
  date: string;
  dateShort: string;
  totalVolumeKg: number;
  totalReps: number;
  peak1RM: number;
  exercisesCount: number;
}

/**
 * Redondea al múltiplo de 0.5 kg más cercano.
 */
function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

/**
 * Estima 1RM mediante fórmula de Epley.
 * Limita reps a 12 para evitar sobreestimación en series de resistencia.
 */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(reps) || weightKg <= 0 || reps <= 0) {
    return 0;
  }
  const safeReps = Math.min(Math.round(reps), 12);
  if (safeReps <= 1) {
    return roundHalf(weightKg);
  }
  return roundHalf(weightKg * (1 + safeReps / 30));
}

/**
 * Desglose greedy de discos por cada lado de barra (o peso por lado si barKg = 0).
 */
export function calculateBarbellPlates(
  targetKg: number,
  barKg: number = 20,
  plates: readonly number[] = STANDARD_PLATES_KG
): PlateBreakdown {
  const safeTarget = Number.isFinite(targetKg) ? Math.max(0, targetKg) : 0;
  const safeBar = Number.isFinite(barKg) ? Math.max(0, barKg) : 20;

  if (safeTarget <= safeBar) {
    return {
      targetKg: safeTarget,
      barKg: safeBar,
      perSide: [],
      achievableTotalKg: safeTarget > 0 ? Math.min(safeTarget, safeBar) : 0,
      leftoverPerSide: 0,
      isBarOnly: true,
    };
  }

  let sideRemaining = (safeTarget - safeBar) / 2;
  const perSide: number[] = [];

  for (const plate of plates) {
    while (sideRemaining + 1e-9 >= plate) {
      perSide.push(plate);
      sideRemaining -= plate;
    }
  }

  const loadedPerSide = perSide.reduce((sum, p) => sum + p, 0);
  const leftoverPerSide = Math.max(0, Math.round(sideRemaining * 100) / 100);

  return {
    targetKg: safeTarget,
    barKg: safeBar,
    perSide,
    achievableTotalKg: Math.round((safeBar + loadedPerSide * 2) * 100) / 100,
    leftoverPerSide,
    isBarOnly: perSide.length === 0,
  };
}

/**
 * Genera una rampa progresiva de calentamiento de hasta 3 series previas al peso objetivo
 * (40% x 8, 60% x 5, 80% x 3), redondeando a pasos de 2.5 kg y respetando el peso de la barra.
 */
export function calculateWarmupRamp(
  workingWeightKg: number,
  barKg: number = 20
): WarmupSetRecommendation[] {
  if (!Number.isFinite(workingWeightKg) || workingWeightKg < 20) {
    return [];
  }

  const safeBar = Number.isFinite(barKg) ? Math.max(0, barKg) : 20;
  if (workingWeightKg <= safeBar + 2.5) {
    return [];
  }

  const roundToStep = (val: number) => Math.round(val / 2.5) * 2.5;
  const steps: Array<[number, number, string]> = [
    [0.4, 8, '40%'],
    [0.6, 5, '60%'],
    [0.8, 3, '80%'],
  ];

  const out: WarmupSetRecommendation[] = [];
  for (const [ratio, reps, percentLabel] of steps) {
    const rawTarget = roundToStep(workingWeightKg * ratio);
    const weightKg = safeBar > 0 ? Math.max(safeBar, rawTarget) : rawTarget;
    if (
      weightKg > 0 &&
      weightKg < workingWeightKg &&
      (out.length === 0 || weightKg > out[out.length - 1].weightKg)
    ) {
      out.push({
        step: out.length + 1,
        percentLabel,
        weightKg,
        reps,
        perSide: calculateBarbellPlates(weightKg, safeBar).perSide,
      });
    }
  }

  return out;
}

/**
 * Calcula zonas de entrenamiento basadas en 1RM estimado.
 */
export function getTrainingZonesFrom1RM(oneRmKg: number): {
  strengthKg: number;
  hypertrophyKg: number;
  speedKg: number;
} {
  if (!Number.isFinite(oneRmKg) || oneRmKg <= 0) {
    return { strengthKg: 0, hypertrophyKg: 0, speedKg: 0 };
  }
  const round25 = (v: number) => Math.round(v / 2.5) * 2.5;
  return {
    strengthKg: round25(oneRmKg * 0.875),
    hypertrophyKg: round25(oneRmKg * 0.75),
    speedKg: round25(oneRmKg * 0.6),
  };
}

function formatDateShort(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const monthIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  return `${parseInt(parts[2], 10)} ${months[monthIdx] || parts[1]}`;
}

/**
 * Convierte el historial de un ejercicio en una serie cronológica ascendente (izquierda -> derecha).
 */
export function buildExerciseStrengthSeries(
  record?: MinimalExerciseHistoryRecord
): StrengthSessionPoint[] {
  if (!record || !Array.isArray(record.history) || record.history.length === 0) {
    return [];
  }

  const chronological = [...record.history].sort((a, b) => a.date.localeCompare(b.date));

  return chronological
    .map((entry) => {
      const sets = Array.isArray(entry.sets) ? entry.sets : [];
      let bestWeightKg = 0;
      let bestRepsForMaxWeight = 0;
      let totalVolumeKg = 0;
      let totalReps = 0;
      let estimated1RM = 0;

      for (const s of sets) {
        const w = Number.isFinite(s.weightKg) ? Math.max(0, s.weightKg) : 0;
        const r = Number.isFinite(s.reps) ? Math.max(0, s.reps) : 0;
        totalReps += r;
        totalVolumeKg += w * r;

        if (w > bestWeightKg || (w === bestWeightKg && r > bestRepsForMaxWeight)) {
          bestWeightKg = w;
          bestRepsForMaxWeight = r;
        }

        const set1RM = calculateEpley1RM(w, r);
        if (set1RM > estimated1RM) {
          estimated1RM = set1RM;
        }
      }

      return {
        date: entry.date,
        dateShort: formatDateShort(entry.date),
        bestWeightKg: Math.round(bestWeightKg * 10) / 10,
        bestRepsForMaxWeight,
        totalVolumeKg: Math.round(totalVolumeKg),
        totalReps,
        estimated1RM,
        setsCount: sets.length,
      };
    })
    .filter((p) => p.setsCount > 0);
}

/**
 * Resume todos los ejercicios registrados en Logbook ordenados por última sesión descendente.
 */
export function summarizeAllExercises(
  logsByExercise: Record<string, MinimalExerciseHistoryRecord>,
  resolveName?: (exerciseId: string) => string
): ExerciseStrengthSummary[] {
  const summaries: ExerciseStrengthSummary[] = [];

  for (const [id, record] of Object.entries(logsByExercise || {})) {
    const series = buildExerciseStrengthSeries(record);
    if (series.length === 0) continue;

    let bestWeightKg = record.bestWeightKg || 0;
    let best1RM = 0;
    for (const pt of series) {
      if (pt.bestWeightKg > bestWeightKg) bestWeightKg = pt.bestWeightKg;
      if (pt.estimated1RM > best1RM) best1RM = pt.estimated1RM;
    }

    const latest = series[series.length - 1];
    const prev = series.length >= 2 ? series[series.length - 2] : null;

    const delta1RMPercent =
      prev && prev.estimated1RM > 0 && latest.estimated1RM > 0
        ? Math.round(((latest.estimated1RM - prev.estimated1RM) / prev.estimated1RM) * 100)
        : null;

    const prevVolMetric = prev ? (prev.totalVolumeKg > 0 ? prev.totalVolumeKg : prev.totalReps) : 0;
    const latestVolMetric = latest.totalVolumeKg > 0 ? latest.totalVolumeKg : latest.totalReps;
    const deltaVolumePercent =
      prev && prevVolMetric > 0
        ? Math.round(((latestVolMetric - prevVolMetric) / prevVolMetric) * 100)
        : null;

    const resolvedName =
      record.exerciseName || (resolveName ? resolveName(id) : '') || id;

    summaries.push({
      exerciseId: id,
      exerciseName: resolvedName,
      sessionsCount: series.length,
      bestWeightKg,
      best1RM,
      latestVolumeKg: latest.totalVolumeKg,
      latest1RM: latest.estimated1RM,
      delta1RMPercent,
      deltaVolumePercent,
      hasWeightData: bestWeightKg > 0,
      series,
    });
  }

  return summaries.sort((a, b) => {
    const aLast = a.series[a.series.length - 1]?.date || '';
    const bLast = b.series[b.series.length - 1]?.date || '';
    if (aLast !== bLast) return bLast.localeCompare(aLast);
    return b.best1RM - a.best1RM;
  });
}

/**
 * Construye una curva global de volumen y pico de fuerza agregada por fecha (YYYY-MM-DD).
 */
export function buildGlobalSessionVolumeSeries(
  logsByExercise: Record<string, MinimalExerciseHistoryRecord>
): GlobalSessionPoint[] {
  const byDate = new Map<
    string,
    { totalVolumeKg: number; totalReps: number; peak1RM: number; exerciseIds: Set<string> }
  >();

  for (const [id, record] of Object.entries(logsByExercise || {})) {
    const series = buildExerciseStrengthSeries(record);
    for (const pt of series) {
      const existing = byDate.get(pt.date) || {
        totalVolumeKg: 0,
        totalReps: 0,
        peak1RM: 0,
        exerciseIds: new Set<string>(),
      };
      existing.totalVolumeKg += pt.totalVolumeKg;
      existing.totalReps += pt.totalReps;
      if (pt.estimated1RM > existing.peak1RM) existing.peak1RM = pt.estimated1RM;
      existing.exerciseIds.add(id);
      byDate.set(pt.date, existing);
    }
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, agg]) => ({
      date,
      dateShort: formatDateShort(date),
      totalVolumeKg: Math.round(agg.totalVolumeKg),
      totalReps: agg.totalReps,
      peak1RM: agg.peak1RM,
      exercisesCount: agg.exerciseIds.size,
    }));
}
