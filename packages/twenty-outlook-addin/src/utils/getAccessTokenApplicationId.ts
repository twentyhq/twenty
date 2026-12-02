import { isDefined } from 'twenty-shared/utils';

import { accessTokenPayloadSchema } from '../validation-schemas/accessTokenPayloadSchema';

// Read without verifying: the server checks the token, this only picks which cards to enable
export const getAccessTokenApplicationId = (
  accessToken: string,
): string | null => {
  const encodedPayload = accessToken.split('.')[1];

  if (!isDefined(encodedPayload)) {
    return null;
  }

  try {
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')),
    );
    const result = accessTokenPayloadSchema.safeParse(payload);

    return result.success ? result.data.applicationId : null;
  } catch {
    return null;
  }
};
