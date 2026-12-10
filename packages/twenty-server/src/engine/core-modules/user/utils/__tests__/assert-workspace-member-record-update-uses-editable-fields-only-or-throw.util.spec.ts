import { FieldMetadataType } from 'twenty-shared/types';

import { CommonQueryRunnerException } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow } from 'src/engine/core-modules/user/utils/assert-workspace-member-record-update-uses-editable-fields-only-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const buildWorkspaceMemberFlatFieldMetadata = ({
  name,
  applicationUniversalIdentifier,
}: {
  name: string;
  applicationUniversalIdentifier: string;
}) =>
  getFlatFieldMetadataMock({
    name,
    applicationUniversalIdentifier,
    universalIdentifier: name,
    objectMetadataId: 'workspace-member-object-metadata-id',
    type: FieldMetadataType.TEXT,
  });

const WORKSPACE_MEMBER_FLAT_FIELD_METADATAS = [
  ...[
    'id',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'createdBy',
    'updatedBy',
    'position',
    'name',
    'locale',
    'jobTitle',
    'userId',
    'userEmail',
    'inboxMessages',
  ].map((name) =>
    buildWorkspaceMemberFlatFieldMetadata({
      name,
      applicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION.universalIdentifier,
    }),
  ),
  ...['agentMessages', 'customFavoriteColor'].map((name) =>
    buildWorkspaceMemberFlatFieldMetadata({
      name,
      applicationUniversalIdentifier: 'workspace-custom-application',
    }),
  ),
];

const assertUpdate = (update: object) =>
  assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow({
    update,
    workspaceMemberFlatFieldMetadatas: WORKSPACE_MEMBER_FLAT_FIELD_METADATAS,
  });

describe('assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow', () => {
  it.each([
    'id',
    'deletedAt',
    'userId',
    'userEmail',
    'createdAt',
    'createdBy',
    'updatedAt',
    'position',
    'inboxMessages',
  ] as const)('should throw when the update includes %s', (fieldName) => {
    expect(() => assertUpdate({ [fieldName]: 'value' })).toThrow(
      CommonQueryRunnerException,
    );

    expect(() => assertUpdate({ [fieldName]: 'value' })).toThrow(
      `Cannot update workspaceMember field: ${fieldName}`,
    );
  });

  it('should throw when a blocked field is mixed with allowed fields', () => {
    expect(() =>
      assertUpdate({ name: { firstName: 'Jane' }, deletedAt: null }),
    ).toThrow(CommonQueryRunnerException);
  });

  it('should not throw for settings fields, the injected updatedBy and custom fields', () => {
    expect(() =>
      assertUpdate({
        name: { firstName: 'Jane', lastName: 'Doe' },
        locale: 'fr-FR',
        jobTitle: 'CTO',
        updatedBy: { source: 'MANUAL' },
        customFavoriteColor: 'blue',
      }),
    ).not.toThrow();
  });

  it('should not throw for a custom field sharing a standard field internal key', () => {
    expect(() => assertUpdate({ agentMessages: 'value' })).not.toThrow();
  });
});
