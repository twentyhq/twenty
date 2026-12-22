import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import {
  appendCommonExceptionCode,
  CustomException,
} from 'src/utils/custom-exception';

export class CustomHostnameException extends CustomException<
  keyof typeof CustomHostnameExceptionCode
> {
  constructor(
    message: string,
    code: keyof typeof CustomHostnameExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ?? msg`A custom hostname error occurred.`,
    });
  }
}

export const CustomHostnameExceptionCode = appendCommonExceptionCode({
  HOSTNAME_ALREADY_REGISTERED: 'HOSTNAME_ALREADY_REGISTERED',
  HOSTNAME_NOT_REGISTERED: 'HOSTNAME_NOT_REGISTERED',
  INVALID_INPUT_DATA: 'INVALID_INPUT_DATA',
  CLOUDFLARE_CLIENT_NOT_INITIALIZED: 'CLOUDFLARE_CLIENT_NOT_INITIALIZED',
  MULTIPLE_HOSTNAMES_FOUND: 'MULTIPLE_HOSTNAMES_FOUND',
  MISSING_PUBLIC_DOMAIN_URL: 'MISSING_PUBLIC_DOMAIN_URL',
} as const);
