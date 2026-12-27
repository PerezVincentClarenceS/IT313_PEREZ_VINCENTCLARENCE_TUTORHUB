import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { THEMES, type ThemeName, type ThemeColors } from '../theme';

type ThemeContextType = {
  theme: ThemeName;
  colors: ThemeColors;
  setTheme: (theme: ThemeName) => Promise<void>;
  isThemeLoading: boolean;
};

const STORAGE_KEY = '@tutorhub_theme';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>('light');
  const [isThemeLoading, setIsThemeLoading] = useState(true);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(STORAGE_KEY);

        if (
          savedTheme === 'light' ||
          savedTheme === 'dark' ||
          savedTheme === 'pink' ||
          savedTheme === 'lime'
        ) {
          setThemeState(savedTheme);
        }
      } catch (error) {
        console.warn('Could not load saved theme:', error);
      } finally {
        setIsThemeLoading(false);
      }
    };

    loadTheme();
  }, []);

  const setTheme = useCallback(async (nextTheme: ThemeName) => {
    setThemeState(nextTheme);

    try {
      await AsyncStorage.setItem(STORAGE_KEY, nextTheme);
    } catch (error) {
      console.warn('Could not save theme:', error);
    }
  }, []);

  const value = useMemo(
    () => ({
      theme,
      colors: THEMES[theme],
      setTheme,
      isThemeLoading,
    }),
    [theme, setTheme, isThemeLoading],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }

  return context;
}