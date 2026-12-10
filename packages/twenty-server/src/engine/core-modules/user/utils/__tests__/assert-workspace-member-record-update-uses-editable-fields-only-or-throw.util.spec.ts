import { CommonQueryRunnerException } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow } from 'src/engine/core-modules/user/utils/assert-workspace-member-record-update-uses-editable-fields-only-or-throw.util';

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
    'accountOwnerForCompanies',
  ] as const)('should throw when the update includes %s', (fieldName) => {
    expect(() =>
      assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow({
        update: { [fieldName]: 'value' },
      }),
    ).toThrow(CommonQueryRunnerException);

    expect(() =>
      assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow({
        update: { [fieldName]: 'value' },
      }),
    ).toThrow(`Cannot update workspaceMember field: ${fieldName}`);
  });

  it('should throw when a blocked field is mixed with allowed fields', () => {
    expect(() =>
      assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow({
        update: { name: { firstName: 'Jane' }, deletedAt: null },
      }),
    ).toThrow(CommonQueryRunnerException);
  });

  it('should not throw for settings fields, the injected updatedBy and custom fields', () => {
    expect(() =>
      assertWorkspaceMemberRecordUpdateUsesEditableFieldsOnlyOrThrow({
        update: {
          name: { firstName: 'Jane', lastName: 'Doe' },
          locale: 'fr-FR',
          jobTitle: 'CTO',
          updatedBy: { source: 'MANUAL' },
          customFavoriteColor: 'blue',
        },
      }),
    ).not.toThrow();
  });
});
