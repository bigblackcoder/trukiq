import { Platform } from 'react-native';

// TruckIQ Design System - Theme Tokens
// Based on UI/UX Rebuild Brief specifications

export const colors = {
  // Light Mode (default)
  light: {
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceAlt: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    border: '#E2E8F0',

    // Accent colors
    primary: '#3B82F6',
    primaryDark: '#2563EB',
    success: '#22C55E',
    warning: '#F97316',
    danger: '#EF4444',

    // Extended palette
    indigo: '#6366F1',
    purple: '#8B5CF6',
    cyan: '#06B6D4',
    orange: '#F59E0B',
  },

  // Dark Mode
  dark: {
    background: '#0B1020',
    surface: '#1E293B',
    surfaceAlt: '#0F172A',
    textPrimary: '#F9FAFB',
    textSecondary: '#94A3B8',
    border: '#334155',

    // Accent colors (same as light)
    primary: '#3B82F6',
    primaryDark: '#2563EB',
    success: '#22C55E',
    warning: '#F97316',
    danger: '#EF4444',

    // Extended palette
    indigo: '#6366F1',
    purple: '#8B5CF6',
    cyan: '#06B6D4',
    orange: '#F59E0B',
  },
};

// Platform-specific shadow definitions
export const shadows = {
  sm: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
    },
    android: {
      elevation: 2,
    },
    web: {
      boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    },
  }),

  md: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
    },
    android: {
      elevation: 4,
    },
    web: {
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    },
  }),

  lg: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
    },
    android: {
      elevation: 8,
    },
    web: {
      boxShadow: '0 12px 24px rgba(0,0,0,0.15)',
    },
  }),

  // Card-specific shadow
  card: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
    },
    android: {
      elevation: 2,
    },
    web: {
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    },
  }),

  // Header shadow
  header: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
    },
    android: {
      elevation: 3,
    },
    web: {
      boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
    },
  }),

  // No shadow
  none: Platform.select({
    ios: {
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
    },
    android: {
      elevation: 0,
    },
    web: {
      boxShadow: 'none',
    },
  }),
};

// Typography scale
export const typography = {
  // Headings
  h1: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
  },
  h2: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 28,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
  },

  // Body text
  body: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  bodyLarge: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },

  // Small text
  caption: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  captionMedium: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },

  // Labels
  label: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Numbers/metrics
  metric: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 28,
  },
  metricLarge: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 40,
  },
};

// Spacing scale (in pixels)
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
};

// Border radius
export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

// Status colors for alerts/badges
export const statusColors = {
  normal: {
    background: 'transparent',
    border: 'transparent',
    text: '#334155',
  },
  warning: {
    background: '#FEF3C7',
    border: '#F59E0B',
    text: '#D97706',
  },
  critical: {
    background: '#FEE2E2',
    border: '#EF4444',
    text: '#B91C1C',
  },
  success: {
    background: '#DCFCE7',
    border: '#22C55E',
    text: '#16A34A',
  },
  info: {
    background: '#DBEAFE',
    border: '#3B82F6',
    text: '#2563EB',
  },
};

// Helper function to get theme colors based on mode
export const getThemeColors = (isDark = false) => {
  return isDark ? colors.dark : colors.light;
};

// Default export for easy importing
const theme = {
  colors,
  shadows,
  typography,
  spacing,
  borderRadius,
  statusColors,
  getThemeColors,
};

export default theme;
