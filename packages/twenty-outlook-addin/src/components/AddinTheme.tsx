import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import { type ReactNode } from 'react';
import { ThemeProvider } from 'twenty-ui/theme';
import 'twenty-ui/theme-dark.css';
import 'twenty-ui/theme-light.css';

import { useOfficeColorScheme } from '../hooks/useOfficeColorScheme';

type AddinThemeProps = {
  children: ReactNode;
};

export const AddinTheme = ({ children }: AddinThemeProps) => {
  const colorScheme = useOfficeColorScheme();

  return <ThemeProvider colorScheme={colorScheme}>{children}</ThemeProvider>;
};
