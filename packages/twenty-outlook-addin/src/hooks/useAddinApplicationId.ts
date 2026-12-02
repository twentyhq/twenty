import { isDefined } from 'twenty-shared/utils';

import { getAccessTokenApplicationId } from '../utils/getAccessTokenApplicationId';
import { readStoredSession } from '../utils/sessionStore';
import { useAsyncData } from './useAsyncData';

const loadAddinApplicationId = async () => {
  const session = await readStoredSession();

  return isDefined(session)
    ? getAccessTokenApplicationId(session.accessToken)
    : null;
};

export const useAddinApplicationId = (): string | null => {
  const applicationId = useAsyncData({
    key: 'addin-application-id',
    load: loadAddinApplicationId,
  });

  return applicationId?.status === 'loaded' ? applicationId.data : null;
};
