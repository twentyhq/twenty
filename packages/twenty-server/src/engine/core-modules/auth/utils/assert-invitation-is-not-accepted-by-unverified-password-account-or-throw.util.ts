import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AppTokenEntity } from 'src/engine/core-modules/app-token/app-token.entity';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type UserEntity } from 'src/engine/core-modules/user/user.entity';

export const assertInvitationIsNotAcceptedByUnverifiedPasswordAccountOrThrow =
  ({
    existingUser,
    invitation,
  }: {
    existingUser: Pick<UserEntity, 'passwordHash' | 'isEmailVerified'> | null;
    invitation: AppTokenEntity | undefined;
  }): void => {
    if (
      isDefined(existingUser) &&
      isDefined(invitation) &&
      isNonEmptyString(existingUser.passwordHash) &&
      !existingUser.isEmailVerified
    ) {
      throw new AuthException(
        'An unverified account already exists for this email. Verify its email or reset its password before accepting the invitation.',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`An unverified account already exists for this email. Verify its email or reset its password before accepting the invitation.`,
        },
      );
    }
  };
