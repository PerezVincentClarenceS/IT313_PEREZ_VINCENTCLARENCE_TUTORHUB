export type ThemeName = 'light' | 'dark' | 'pink' | 'lime';

export type ThemeColors = {
  primary: string;
  primaryDark: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  danger: string;
  warning: string;
  success: string;
};

export const THEMES: Record<ThemeName, ThemeColors> = {
  light: {
    primary: '#164E48',
    primaryDark: '#103B36',
    secondary: '#38BDF8',
    accent: '#F59E0B',
    background: '#FAF7F0',
    surface: '#FFFFFF',
    text: '#263238',
    textSecondary: '#64748B',
    border: '#E5EDEB',
    danger: '#DC2626',
    warning: '#D97706',
    success: '#15803D',
  },

  dark: {
    primary: '#5EEAD4',
    primaryDark: '#99F6E4',
    secondary: '#7DD3FC',
    accent: '#FBBF24',
    background: '#101A19',
    surface: '#1B2927',
    text: '#F1F5F4',
    textSecondary: '#A7B8B4',
    border: '#344541',
    danger: '#F87171',
    warning: '#FBBF24',
    success: '#4ADE80',
  },

  pink: {
    primary: '#DB2777',
    primaryDark: '#9D174D',
    secondary: '#F472B6',
    accent: '#FB7185',
    background: '#FFF1F6',
    surface: '#FFFFFF',
    text: '#4A1930',
    textSecondary: '#9D6680',
    border: '#F7C9DC',
    danger: '#DC2626',
    warning: '#D97706',
    success: '#15803D',
  },

  lime: {
    primary: '#65A30D',
    primaryDark: '#3F6212',
    secondary: '#A3E635',
    accent: '#EAB308',
    background: '#F7FCEB',
    surface: '#FFFFFF',
    text: '#283618',
    textSecondary: '#718355',
    border: '#DDEABF',
    danger: '#DC2626',
    warning: '#D97706',
    success: '#15803D',
  },
};

export const COLORS = THEMES.light;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  full: 999,
};