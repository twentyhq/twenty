import { isDefined } from 'twenty-sdk/utils';

import { getUnipileUserProfile } from 'src/unipile/utils/get-unipile-user-profile.util';

export const getUnipileUserVisit = async (parameters: {
  accountId: string;
  userId: string;
  deadlineAtMs?: number;
}): Promise<{ providerId: string; notifyVisitToken: string | undefined }> => {
  const { id, specifics } = await getUnipileUserProfile(parameters);

  return {
    providerId: id,
    notifyVisitToken:
      isDefined(specifics) && 'notify_visit_token' in specifics
        ? specifics.notify_visit_token
        : undefined,
  };
};
