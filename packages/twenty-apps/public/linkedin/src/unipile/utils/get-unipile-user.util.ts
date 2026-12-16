import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { getUnipileUserProfile } from 'src/unipile/utils/get-unipile-user-profile.util';

export const getUnipileUser = async (parameters: {
  accountId: string;
  userId: string;
  deadlineAtMs?: number;
}): Promise<UnipileUser> => getUnipileUserProfile(parameters);
