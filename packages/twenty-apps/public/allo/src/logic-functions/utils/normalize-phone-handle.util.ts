import { isNonEmptyString } from '@sniptt/guards';

export const normalizePhoneHandle = (
  phoneNumber: string | null,
): string | null => {
  if (!isNonEmptyString(phoneNumber)) {
    return null;
  }

  const digits = phoneNumber.replace(/\D/g, '');

  if (digits.length === 0) {
    return null;
  }

  return phoneNumber.trim().startsWith('+') ? `+${digits}` : digits;
};
