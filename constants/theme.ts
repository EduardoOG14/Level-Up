export const Colors = {
  // Background (Ink Ramp: pizarra profunda de telemetría nocturna)
  bg: {
    primary: '#07080D',
    secondary: '#0B0D14',
    card: '#11141C',
    elevated: '#1A1E28',
    deepCard: '#0B0D14',
    glass: 'rgba(17, 20, 28, 0.92)',
  },
  // Brand (Acento único cian de instrumento + estados semánticos contenidos)
  brand: {
    primary: '#00E5FF',
    secondary: '#8B5CF6',
    accent: '#00E5FF',
    danger: '#E5484D',
    success: '#4CC38A',
    gold: '#E0B14C',
    info: '#38BDF8',
  },
  // Semantic accent aliases (Ink muted states)
  accent: {
    cyan: '#00E5FF',
    green: '#4CC38A',
    gold: '#E0B14C',
    red: '#E5484D',
  },
  // Rank colors (Progresión E -> SSS)
  ranks: {
    E: '#858EA3',
    D: '#A8A29E',
    C: '#CBD5E1',
    B: '#00E5FF',
    A: '#8B5CF6',
    S: '#E0B14C',
    SS: '#E5484D',
    SSS: '#FBBF24',
  },
  // Text (3 roles del ramp Ink con contraste >= 4.5:1)
  text: {
    primary: '#EEF0F5',
    secondary: '#A3A9B8',
    muted: '#858EA3',
    light: '#EEF0F5',
    inverse: '#07080D',
  },
  // UI (Hairlines al 8-12% sobre tinta, sin bordes neón)
  border: 'rgba(238, 240, 245, 0.10)',
  borderSubtle: 'rgba(238, 240, 245, 0.06)',
  borderAccent: 'rgba(0, 229, 255, 0.28)',
  borderViolet: 'rgba(139, 92, 246, 0.28)',
  lineIcon: '#232836',
  overlay: 'rgba(7, 8, 13, 0.88)',
};

export const Fonts = {
  light: 'Inter_300Light',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_600SemiBold',
  extrabold: 'Inter_600SemiBold',
  sizes: {
    xs: 12,
    sm: 13,
    base: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 34,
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
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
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
