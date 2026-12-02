import { isNonEmptyString } from '@sniptt/guards';
import { useCallback, useContext } from 'react';
import { createPath, parsePath } from 'react-router-dom';
import { type AppPath, type NavigateOptions } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, getAppPath } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';

type NavigateAppOptions = NavigateOptions & { hash?: string };

// Stable across renders so effects can depend on it.
export const useNavigateApp = () => {
  const appNavigator = useContext(AppNavigatorContext);

  return useCallback(
    <T extends AppPath>(
      to: T,
      params?: Parameters<typeof getAppPath<T>>[1],
      queryParams?: Record<string, any>,
      options?: NavigateAppOptions,
    ) => {
      assertIsDefinedOrThrow(appNavigator);

      const appPath = getAppPath(to, params, queryParams);
      const path = isNonEmptyString(options?.hash)
        ? createPath({ ...parsePath(appPath), hash: options.hash })
        : appPath;

      if (options?.replace === true) {
        appNavigator.replace(path, options.state, options);

        return;
      }

      appNavigator.push(path, options?.state, options);
    },
    [appNavigator],
  );
};
