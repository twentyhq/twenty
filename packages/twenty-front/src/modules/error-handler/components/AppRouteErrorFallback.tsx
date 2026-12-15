import { useRouteError } from 'react-router-dom';

import { AppFullScreenErrorFallback } from '@/error-handler/components/AppFullScreenErrorFallback';
import { convertUnknownToError } from '@/error-handler/utils/convertUnknownToError';
import { reloadWindow } from '~/utils/reloadWindow';

export const AppRouteErrorFallback = () => {
  const routeError = useRouteError();

  return (
    <AppFullScreenErrorFallback
      error={convertUnknownToError(routeError)}
      resetErrorBoundary={reloadWindow}
    />
  );
};
