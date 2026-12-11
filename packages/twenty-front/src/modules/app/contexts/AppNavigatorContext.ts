import { createContext } from 'react';
import { type To } from 'react-router-dom';

import { type AppNavigatorOptions } from '@/app/types/AppNavigatorOptions';

type AppNavigate = (
  to: To,
  state?: unknown,
  options?: AppNavigatorOptions,
) => void;

export type AppNavigator = {
  push: AppNavigate;
  replace: AppNavigate;
};

export const AppNavigatorContext = createContext<AppNavigator | null>(null);
