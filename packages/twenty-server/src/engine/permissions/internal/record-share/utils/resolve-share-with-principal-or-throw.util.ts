/* @license Enterprise */

import { msg } from '@lingui/core/macro';
import { RecordSharePrincipalType } from 'twenty-shared/types';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { GENERAL_RECORD_SHARE_ACCESS_LEVELS } from 'src/engine/permissions/internal/record-share/constants/general-record-share-access-levels.constant';
import { GRANTABLE_RECORD_SHARE_ACCESS_LEVELS } from 'src/engine/permissions/internal/record-share/constants/grantable-record-share-access-levels.constant';
import {
  RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';
import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';
import { type ShareWithInput } from 'src/engine/permissions/record-share/types/share-with-input.type';
import { findSingleRecordSharePrincipal } from 'src/engine/permissions/internal/record-share/utils/find-single-record-share-principal.util';

export const resolveShareWithPrincipalOrThrow = (
  shareWithEntry: ShareWithInput | null,
): Pick<RecordShareInput, 'principalId' | 'principalType' | 'accessLevel'> => {
  const principal = isDefined(shareWithEntry)
    ? findSingleRecordSharePrincipal(shareWithEntry)
    : undefined;

  if (!isDefined(shareWithEntry) || !isDefined(principal)) {
    throw new RecordShareException(
      'Each shareWith entry must target exactly one of workspaceMemberId, roleId or everyone',
      RecordShareExceptionCode.INVALID_SHARE_WITH,
      {
        userFriendlyMessage: msg`Each shareWith entry must target exactly one of workspaceMemberId, roleId or everyone`,
      },
    );
  }

  if (
    principal.principalType !== RecordSharePrincipalType.EVERYONE &&
    !isValidUuid(principal.principalId)
  ) {
    throw new RecordShareException(
      `shareWith principal "${principal.principalId}" is not a valid UUID`,
      RecordShareExceptionCode.INVALID_SHARE_WITH,
      { userFriendlyMessage: msg`Invalid UUID format.` },
    );
  }

  // Everyone holds the general access of the record; named principals are
  // granted access, so NONE means nothing for them
  const allowedAccessLevels =
    principal.principalType === RecordSharePrincipalType.EVERYONE
      ? GENERAL_RECORD_SHARE_ACCESS_LEVELS
      : GRANTABLE_RECORD_SHARE_ACCESS_LEVELS;

  if (!allowedAccessLevels.includes(shareWithEntry.accessLevel)) {
    throw new RecordShareException(
      `shareWith access level "${shareWithEntry.accessLevel}" must be one of ${allowedAccessLevels.join(', ')}`,
      RecordShareExceptionCode.INVALID_SHARE_WITH,
      { userFriendlyMessage: msg`Invalid access level.` },
    );
  }

  return { ...principal, accessLevel: shareWithEntry.accessLevel };
};
