import { msg } from '@lingui/core/macro';

import {
  AuthException,
  type AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';

export type MemberSuspendedExceptionCode =
  | typeof AuthExceptionCode.FORBIDDEN_EXCEPTION
  | typeof AuthExceptionCode.UNAUTHENTICATED;

// A suspension can be lifted, so callers that clean up after a lost access tell it apart
export class MemberSuspendedException extends AuthException {
  constructor(code: MemberSuspendedExceptionCode) {
    super('User is suspended in this workspace', code, {
      userFriendlyMessage: msg`Your access to this workspace is suspended. Contact a workspace admin.`,
    });
  }
}
