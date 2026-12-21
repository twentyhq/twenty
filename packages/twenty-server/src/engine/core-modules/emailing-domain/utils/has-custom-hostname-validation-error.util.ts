import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

export const hasCustomHostnameValidationError = (
  ssl: CustomHostnameListResponse['ssl'],
  text: string,
): boolean =>
  (ssl.validation_errors ?? []).some((validationError) =>
    validationError.message?.toLowerCase().includes(text),
  );
