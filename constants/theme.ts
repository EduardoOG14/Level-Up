export const Colors = {
  // Background (Figma MaxFit Dark Mode: Carbon + Deep Obsidian Layers)
  bg: {
    primary: '#0B0B0B',
    secondary: '#121212',
    card: '#181818',
    elevated: '#1F1F1F',
    deepCard: '#010101',
  },
  // Brand (Figma Main Color & Orange/400 Accent)
  brand: {
    primary: '#FB6514',    // Figma Main Color / Orange 500
    secondary: '#FD853A',  // Figma Orange 400
    accent: '#FB6514',     // Primary CTA / XP / active progress
    danger: '#EF4444',     // Red alert
    success: '#10B981',    // Green success
    info: '#FD853A',       // Highlight orange
  },
  // Rank colors (Preserving semantic progression tiers)
  ranks: {
    E: '#98A2B3',   // Gray 400
    D: '#78716C',   // Bronze
    C: '#D1D5DB',   // Silver
    B: '#FD853A',   // Orange 400
    A: '#10B981',   // Emerald
    S: '#FB6514',   // Blaze Orange
    SS: '#F59E0B',  // Gold
    SSS: '#FF5A00', // Monarch Flame
  },
  // Text
  text: {
    primary: '#FFFFFF',
    secondary: '#A6AFBE',  // High-readability secondary copy
    muted: '#8892A2',      // Accessible subtle copy (>= 5:1 on #181818)
    light: '#F2F2F2',      // Figma Gray 6
    inverse: '#010101',    // Text on orange/light buttons
  },
  // UI
  border: '#2A2A2E',
  borderSubtle: '#222226',
  borderAccent: '#FB6514',
  lineIcon: '#33363F',
  overlay: 'rgba(0,0,0,0.78)',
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
