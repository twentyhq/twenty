import { msg } from '@lingui/core/macro';
import {
  RESERVED_SYSTEM_FIELD_TYPE_BY_NAME,
  STANDARD_OBJECT_FIELDS,
} from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { WORKSPACE_MEMBER_SETTINGS_UPDATE_ALLOWED_FIELD_NAMES } from 'src/engine/core-modules/user/constants/workspace-member-settings-update-allowed-field-names.constant';

const WORKSPACE_MEMBER_STANDARD_FIELD_NAMES = new Set<string>([
  ...Object.keys(RESERVED_SYSTEM_FIELD_TYPE_BY_NAME),
  ...Object.keys(STANDARD_OBJECT_FIELDS.workspaceMember),
]);

const WORKSPACE_MEMBER_RECORD_UPDATE_ALLOWED_STANDARD_FIELD_NAMES =
  new Set<string>([
    ...WORKSPACE_MEMBER_SETTINGS_UPDATE_ALLOWED_FIELD_NAMES,
    'updatedBy',
  ]);

export const assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow = ({
  update,
}: {
  update: object;
}): void => {
  const blockedFieldName = Object.keys(update).find(
    (fieldName) =>
      WORKSPACE_MEMBER_STANDARD_FIELD_NAMES.has(fieldName) &&
      !WORKSPACE_MEMBER_RECORD_UPDATE_ALLOWED_STANDARD_FIELD_NAMES.has(
        fieldName,
      ),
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
