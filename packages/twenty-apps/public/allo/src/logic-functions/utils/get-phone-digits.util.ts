export const getPhoneDigits = (value: string | null | undefined): string =>
  (value ?? '').replace(/\D/g, '');
