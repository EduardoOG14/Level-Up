export const Colors = {
  // Background (El Sistema: Carbón Profundo + Azul Medianoche)
  bg: {
    primary: '#07090F',
    secondary: '#0B0F1A',
    card: '#0E131F',
    elevated: '#161D2E',
    deepCard: '#0B0F1A',
    glass: 'rgba(14, 19, 31, 0.85)',
  },
  // Brand (Acentos Neón Funcionales Solo Leveling)
  brand: {
    primary: '#00E5FF',    // Cian Eléctrico: Acciones principales, Sistema, EXP
    secondary: '#8B5CF6',  // Violeta Índigo: Logros, Jefes, Sombras, Rangos altos
    accent: '#00E5FF',     // CTA principal y progreso activo
    danger: '#EF4444',     // Rojo Carmesí: Penalizaciones, Racha en peligro, Red Gate
    success: '#10B981',    // Esmeralda: Completado, Descanso protegido, Rodillas Seguras
    gold: '#F59E0B',       // Dorado: Level-Up, Recompensas, Cofre, Rango S+
    info: '#38BDF8',       // Telemetría / Datos biométricos
  },
  // Rank colors (Progresión E -> SSS)
  ranks: {
    E: '#94A3B8',   // Acero
    D: '#A8A29E',   // Bronce
    C: '#CBD5E1',   // Plata
    B: '#00E5FF',   // Cian Sistema
    A: '#8B5CF6',   // Violeta Monarca
    S: '#F59E0B',   // Dorado Legendario
    SS: '#EF4444',  // Carmesí Mítico
    SSS: '#FBBF24', // Llama Dorada Suprema
  },
  // Text (Jerarquía WCAG AA legible sobre #07090F / #0E131F)
  text: {
    primary: '#F8FAFC',
    secondary: '#CBD5E1',
    muted: '#94A3B8',
    light: '#F1F5F9',
    inverse: '#040711',    // Alto contraste sobre botones #00E5FF / #F59E0B
  },
  // UI (Bordes finos luminosos controlados)
  border: 'rgba(148, 163, 184, 0.16)',
  borderSubtle: 'rgba(148, 163, 184, 0.10)',
  borderAccent: 'rgba(0, 229, 255, 0.35)',
  borderViolet: 'rgba(139, 92, 246, 0.38)',
  lineIcon: '#2A344A',
  overlay: 'rgba(4, 7, 15, 0.86)',
};

export const Fonts = {
  light: 'Inter_300Light',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  sizes: {
    xs: 11,
    sm: 13,
    base: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
};

export const Radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 9999,
  full: 9999,
};

/**
 * Calcula color de texto legible (WCAG AA+) según la luminancia del fondo hex (#RRGGBB).
 */
export function getContrastTextColor(bgHex?: string): string {
  if (!bgHex || typeof bgHex !== 'string') return Colors.text.inverse;
  const clean = bgHex.replace('#', '').trim();
  if (clean.length !== 6) return Colors.text.inverse;
  const rRaw = parseInt(clean.slice(0, 2), 16) / 255;
  const gRaw = parseInt(clean.slice(2, 4), 16) / 255;
  const bRaw = parseInt(clean.slice(4, 6), 16) / 255;
  if ([rRaw, gRaw, bRaw].some((v) => Number.isNaN(v))) return Colors.text.inverse;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const L = 0.2126 * lin(rRaw) + 0.7152 * lin(gRaw) + 0.0722 * lin(bRaw);
  return L > 0.179 ? Colors.text.inverse : '#FFFFFF';
}
