import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

const WORKSPACE_MEMBER_RECORD_UPDATE_BLOCKED_FIELD_NAMES = new Set<string>([
  'id',
  'deletedAt',
  'userId',
  'userEmail',
  'createdAt',
  'createdBy',
]);

export const assertWorkspaceMemberRecordUpdateIsAllowedOrThrow = ({
  update,
}: {
  update: object;
}): void => {
  const blockedFieldName = Object.keys(update).find((fieldName) =>
    WORKSPACE_MEMBER_RECORD_UPDATE_BLOCKED_FIELD_NAMES.has(fieldName),
  );

  if (isDefined(blockedFieldName)) {
    throw new CommonQueryRunnerException(
      `Cannot update workspaceMember field: ${blockedFieldName}`,
      CommonQueryRunnerExceptionCode.BAD_REQUEST,
      {
        userFriendlyMessage: msg`"${blockedFieldName}" cannot be updated on a workspace member.`,
      },
    );
  }
};
