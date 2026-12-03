import { createContext } from 'react';
import { type NavigateOptions, type To } from 'react-router-dom';

type AppNavigate = (
  to: To,
  state?: unknown,
  options?: NavigateOptions,
) => { destinationPageInstanceId: string | null };

export type AppNavigator = {
  push: AppNavigate;
  replace: AppNavigate;
};

export const AppNavigatorContext = createContext<AppNavigator | null>(null);
