import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
} from 'twenty-sdk/logic-function';

import { AircallApiService } from 'src/logic-functions/services/aircall-api.service';
import { AircallConnectionRefusedError } from 'src/logic-functions/types/aircall-connection-refused-error';
import { isAircallKeyRejectedError } from 'src/logic-functions/utils/is-aircall-key-rejected-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const AIRCALL_API_KEY_PATTERN = /^[^\s:]+:[^\s:]+$/;

export const aircallIdentifyAccountHandler = async ({
  accessToken,
}: Pick<
  IdentifyAccountPayload,
  'accessToken'
>): Promise<IdentifyAccountResult> => {
  if (!AIRCALL_API_KEY_PATTERN.test(accessToken)) {
    throw new AircallConnectionRefusedError({
      message:
        'Aircall gives you an API ID and an API token. Paste both, joined by a colon and with no spaces: API_ID:API_TOKEN',
    });
  }

  const companyName = await new AircallApiService(accessToken)
    .getCompanyNameOrThrow()
    .catch((error: unknown) => {
      throw new AircallConnectionRefusedError({
        message: isAircallKeyRejectedError(error)
          ? 'Aircall rejected this API key. Check that you pasted the whole API ID and API token, and that the key still exists in Aircall.'
          : `Could not check the API key with Aircall (${toErrorMessage(error)}). Try again in a moment.`,
      });
    });

  return {
    // Aircall gives API keys no company id, only a name that can change
    externalAccountId: null,
    handle: companyName,
    name: companyName,
  };
};
