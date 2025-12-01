import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { colors, shadows, typography, spacing, borderRadius, statusColors } from './index';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState('system'); // 'light', 'dark', 'system'

  const isDark = useMemo(() => {
    if (themeMode === 'system') {
      return systemColorScheme === 'dark';
    }
    return themeMode === 'dark';
  }, [themeMode, systemColorScheme]);

  const themeColors = useMemo(() => {
    return isDark ? colors.dark : colors.light;
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setThemeMode((current) => {
      if (current === 'light') return 'dark';
      if (current === 'dark') return 'light';
      // If system, switch to opposite of current system
      return systemColorScheme === 'dark' ? 'light' : 'dark';
    });
  }, [systemColorScheme]);

  const setTheme = useCallback((mode) => {
    if (['light', 'dark', 'system'].includes(mode)) {
      setThemeMode(mode);
    }
  }, []);

  const value = useMemo(
    () => ({
      // Theme state
      isDark,
      themeMode,

      // Theme colors (shorthand)
      colors: themeColors,

      // All color palettes (light/dark access)
      allColors: colors,

      // Design tokens
      shadows,
      typography,
      spacing,
      borderRadius,
      statusColors,

      // Actions
      toggleTheme,
      setTheme,
    }),
    [isDark, themeMode, themeColors, toggleTheme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// Hook to get specific shadow styles
export function useShadow(shadowType = 'card') {
  return shadows[shadowType] || shadows.card;
}

// Hook to get status-based colors
export function useStatusColors(status = 'normal') {
  return statusColors[status] || statusColors.normal;
}

export default ThemeContext;
