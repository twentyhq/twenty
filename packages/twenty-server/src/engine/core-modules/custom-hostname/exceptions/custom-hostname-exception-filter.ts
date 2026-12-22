import { Catch, type ExceptionFilter } from '@nestjs/common';

import { assertUnreachable } from 'twenty-shared/utils';

import {
  CustomHostnameException,
  CustomHostnameExceptionCode,
} from 'src/engine/core-modules/custom-hostname/exceptions/custom-hostname.exception';

@Catch(CustomHostnameException)
export class CustomHostnameExceptionFilter implements ExceptionFilter {
  catch(exception: CustomHostnameException) {
    switch (exception.code) {
      case CustomHostnameExceptionCode.INTERNAL_SERVER_ERROR:
      case CustomHostnameExceptionCode.HOSTNAME_ALREADY_REGISTERED:
      case CustomHostnameExceptionCode.HOSTNAME_NOT_REGISTERED:
      case CustomHostnameExceptionCode.INVALID_INPUT_DATA:
      case CustomHostnameExceptionCode.CLOUDFLARE_CLIENT_NOT_INITIALIZED:
      case CustomHostnameExceptionCode.MULTIPLE_HOSTNAMES_FOUND:
      case CustomHostnameExceptionCode.MISSING_PUBLIC_DOMAIN_URL:
        throw exception;
      default: {
        assertUnreachable(exception.code);
      }
    }
  }
}
