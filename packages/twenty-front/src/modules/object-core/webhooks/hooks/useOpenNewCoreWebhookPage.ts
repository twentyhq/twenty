import { useCallback } from 'react';
import { AppPath } from 'twenty-shared/types';

import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useOpenNewCoreWebhookPage = () => {
  const navigate = useNavigateApp();

  const openNewCoreWebhookPage = useCallback(
    () => navigate(AppPath.WebhookNewPage),
    [navigate],
  );

  return { openNewCoreWebhookPage };
};
