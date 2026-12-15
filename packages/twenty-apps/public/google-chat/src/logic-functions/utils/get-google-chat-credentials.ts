import { isNonEmptyString, isObject } from '@sniptt/guards';

import { type GoogleChatCredentialsResult } from 'src/logic-functions/types/google-chat-credentials-result.type';

const NOT_CONFIGURED_ERROR =
  'The Google Chat app is not configured: GOOGLE_CHAT_PROJECT_NUMBER and GOOGLE_CHAT_SERVICE_ACCOUNT_KEY must be set on the server.';

const isStringKeyedRecord = (
  value: unknown,
): value is Record<string, unknown> => isObject(value);

const parseServiceAccountKey = (
  serviceAccountKey: string,
): Record<string, unknown> | undefined => {
  try {
    const parsedKey: unknown = JSON.parse(serviceAccountKey);

    return isStringKeyedRecord(parsedKey) ? parsedKey : undefined;
  } catch {
    return undefined;
  }
};

export const getGoogleChatCredentials = (): GoogleChatCredentialsResult => {
  const projectNumber = process.env.GOOGLE_CHAT_PROJECT_NUMBER?.trim();
  const serviceAccountKey = process.env.GOOGLE_CHAT_SERVICE_ACCOUNT_KEY;

  if (
    !isNonEmptyString(projectNumber) ||
    !isNonEmptyString(serviceAccountKey)
  ) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }

  const parsedKey = parseServiceAccountKey(serviceAccountKey);
  const serviceAccountEmail = parsedKey?.client_email;
  const serviceAccountPrivateKey = parsedKey?.private_key;
  const serviceAccountPrivateKeyId = parsedKey?.private_key_id;

  if (
    !isNonEmptyString(serviceAccountEmail) ||
    !isNonEmptyString(serviceAccountPrivateKey)
  ) {
    return {
      success: false,
      error:
        'GOOGLE_CHAT_SERVICE_ACCOUNT_KEY must hold the whole JSON key file of the service account, with its client_email and private_key.',
    };
  }

  return {
    success: true,
    credentials: {
      projectNumber,
      serviceAccountEmail,
      serviceAccountPrivateKey,
      serviceAccountPrivateKeyId: isNonEmptyString(serviceAccountPrivateKeyId)
        ? serviceAccountPrivateKeyId
        : undefined,
    },
  };
};
