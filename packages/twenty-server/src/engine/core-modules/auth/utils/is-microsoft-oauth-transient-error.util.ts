import { isString } from '@sniptt/guards';

export const isMicrosoftOAuthTransientError = (error: unknown): boolean => {
  if (!(error instanceof Error) || !isString(error.message)) {
    return false;
  }

  return error.message.includes('AADSTS650051');
};
