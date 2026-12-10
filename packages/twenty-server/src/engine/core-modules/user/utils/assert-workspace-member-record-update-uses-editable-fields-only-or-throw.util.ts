import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { WORKSPACE_MEMBER_SETTINGS_UPDATE_ALLOWED_FIELD_NAMES } from 'src/engine/core-modules/user/utils/assert-workspace-member-update-non-custom-fields.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { belongsToTwentyStandardApp } from 'src/engine/metadata-modules/utils/belongs-to-twenty-standard-app.util';

const WORKSPACE_MEMBER_RECORD_UPDATE_ALLOWED_STANDARD_FIELD_NAMES =
  new Set<string>([
    ...WORKSPACE_MEMBER_SETTINGS_UPDATE_ALLOWED_FIELD_NAMES,
    'updatedBy',
  ]);

export const assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow = ({
  update,
  workspaceMemberFlatFieldMetadatas,
}: {
  update: object;
  workspaceMemberFlatFieldMetadatas: FlatFieldMetadata[];
}): void => {
  const standardFieldNames = new Set(
    workspaceMemberFlatFieldMetadatas
      .filter((flatFieldMetadata) =>
        belongsToTwentyStandardApp(flatFieldMetadata),
      )
      .map((flatFieldMetadata) => flatFieldMetadata.name),
  );

  const blockedFieldName = Object.keys(update).find(
    (fieldName) =>
      standardFieldNames.has(fieldName) &&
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
