import { isDefined } from 'twenty-sdk/utils';

import { type getUnipileUserProfile } from 'src/unipile/utils/get-unipile-user-profile.util';

type UnipileUserProfile = Awaited<ReturnType<typeof getUnipileUserProfile>>;

type LinkedinProfileSpecifics = Extract<
  NonNullable<UnipileUserProfile['specifics']>,
  { notify_visit_token?: string }
>;

export const getLinkedinProfileSpecifics = (
  profile: Pick<UnipileUserProfile, 'specifics'>,
): Partial<LinkedinProfileSpecifics> => {
  const { specifics } = profile;

  // Profiles only come from LinkedIn accounts, and every LinkedIn specifics field is optional
  return isDefined(specifics) ? (specifics as LinkedinProfileSpecifics) : {};
};
