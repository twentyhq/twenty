import { isNonEmptyString } from '@sniptt/guards';

// Same +digits form as the server's canonicalizePersonHandle, so handles match people
export const normalizePhoneHandle = (
  phoneNumber: string | null,
): string | null => {
  if (!isNonEmptyString(phoneNumber)) {
    return null;
  }

  const digits = phoneNumber.replace(/\D/g, '');

  return isNonEmptyString(digits) ? `+${digits}` : null;
};
