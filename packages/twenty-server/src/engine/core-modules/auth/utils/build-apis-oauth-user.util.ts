import { type Profile } from 'passport';
import { parseJson } from 'twenty-shared/utils';

import { type APIsOAuthRequest } from 'src/engine/core-modules/auth/types/apis-oauth-request.type';
import { type APIsOAuthState } from 'src/engine/core-modules/auth/types/apis-oauth-state.type';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';

export const buildApisOauthUser = ({
  request,
  accessToken,
  refreshToken,
  profile: { name, emails, photos },
}: {
  request: APIsOAuthRequest;
  accessToken: PlaintextString;
  refreshToken: PlaintextString;
  profile: Pick<Profile, 'name' | 'emails' | 'photos'>;
}): APIsOAuthRequest['user'] => {
  const state = parseJson<APIsOAuthState>(request.query.state as string);

  return {
    emails: emails ?? [],
    firstName: name?.givenName,
    lastName: name?.familyName,
    picture: photos?.[0]?.value ?? null,
    accessToken,
    refreshToken,
    transientToken: state?.transientToken ?? '',
    redirectLocation: state?.redirectLocation,
    calendarVisibility: state?.calendarVisibility,
    messageVisibility: state?.messageVisibility,
    skipMessageChannelConfiguration: state?.skipMessageChannelConfiguration,
  };
};
