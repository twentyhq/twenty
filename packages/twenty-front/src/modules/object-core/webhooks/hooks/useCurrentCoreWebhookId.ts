import { matchPath, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

export const useCurrentCoreWebhookId = () => {
  const location = useLocation();

  return matchPath(AppPath.WebhookShowPage, location.pathname)?.params
    .webhookId;
};
