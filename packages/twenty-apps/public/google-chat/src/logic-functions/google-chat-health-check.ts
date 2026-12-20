import {
  type ApplicationHealthCheckResult,
  defineHealthCheck,
} from 'twenty-sdk/define';

import { GOOGLE_CHAT_HEALTH_CHECK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_REJECTED_SERVICE_ACCOUNT_KEY_ERROR_CODES } from 'src/logic-functions/constants/google-chat-rejected-service-account-key-error-codes';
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

      const reason = error.message.replace(/\.+$/, '');

      if (
        GOOGLE_CHAT_REJECTED_SERVICE_ACCOUNT_KEY_ERROR_CODES.some(
          (errorCode) => errorCode === error.errorCode,
        )
      ) {
        return {
          status: 'ERROR',
          title: 'Google rejected the service account key',
          description: `The app cannot post to Google Chat: ${reason}. A server admin has to set a current JSON key in GOOGLE_CHAT_SERVICE_ACCOUNT_KEY.`,
        };
      }

      return {
        status: 'WARNING',
        title: 'The service account key could not be checked',
        description: `The server could not get a token from Google: ${reason}. If this persists, check that the server can reach oauth2.googleapis.com and that GOOGLE_CHAT_SERVICE_ACCOUNT_KEY holds a current JSON key.`,
      };
    }
  };

export default defineHealthCheck({
  universalIdentifier: GOOGLE_CHAT_HEALTH_CHECK_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-health-check',
  description:
    'Reports on the app settings page when the Google Chat server variables are missing, Google refuses the service account key, or the key could not be checked with Google.',
  timeoutSeconds: 30,
  handler: googleChatHealthCheckHandler,
});
