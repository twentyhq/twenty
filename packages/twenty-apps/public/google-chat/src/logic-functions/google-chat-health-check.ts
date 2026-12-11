import {
  type ApplicationHealthCheckResult,
  defineHealthCheck,
} from 'twenty-sdk/define';

import { GOOGLE_CHAT_HEALTH_CHECK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GoogleChatApiError } from 'src/logic-functions/types/google-chat-api-error';
import { getGoogleChatAccessTokenOrThrow } from 'src/logic-functions/utils/get-google-chat-access-token-or-throw';
import { getGoogleChatCredentials } from 'src/logic-functions/utils/get-google-chat-credentials';

export const googleChatHealthCheckHandler =
  async (): Promise<ApplicationHealthCheckResult> => {
    const credentialsResult = getGoogleChatCredentials();

    if (!credentialsResult.success) {
      return {
        status: 'WARNING',
        title: 'The Google Chat app is not configured',
        description: credentialsResult.error,
      };
    }

    try {
      await getGoogleChatAccessTokenOrThrow(credentialsResult.credentials);

      return { status: 'OK' };
    } catch (error) {
      if (!(error instanceof GoogleChatApiError)) {
        throw error;
      }

      console.warn('[google-chat] health check could not get a token', error);

      return {
        status: 'ERROR',
        title: 'Google rejected the service account key',
        description: `The app cannot post to Google Chat: ${error.message}. A server admin has to set a current JSON key in GOOGLE_CHAT_SERVICE_ACCOUNT_KEY.`,
      };
    }
  };

export default defineHealthCheck({
  universalIdentifier: GOOGLE_CHAT_HEALTH_CHECK_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-health-check',
  description:
    'Reports on the app settings page when the Google Chat server variables are missing or Google refuses the service account key.',
  timeoutSeconds: 30,
  handler: googleChatHealthCheckHandler,
});
