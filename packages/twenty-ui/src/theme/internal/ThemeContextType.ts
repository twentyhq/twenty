import { type ThemeColor } from '../constants/MainColorNames';
import { type ThemeType } from '../themeTypes';

export type ThemeContextType = {
  theme: ThemeType;
  colorScheme: 'light' | 'dark';
  explicitTheme?: ThemeType;
  accentColor?: ThemeColor;
};
