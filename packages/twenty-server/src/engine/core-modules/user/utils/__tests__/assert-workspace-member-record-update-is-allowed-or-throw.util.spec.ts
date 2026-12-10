import { CommonQueryRunnerException } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { assertWorkspaceMemberRecordUpdateIsAllowedOrThrow } from 'src/engine/core-modules/user/utils/assert-workspace-member-record-update-is-allowed-or-throw.util';

describe('assertWorkspaceMemberRecordUpdateIsAllowedOrThrow', () => {
  it.each([
    'id',
    'deletedAt',
    'userId',
    'userEmail',
    'createdAt',
    'createdBy',
  ] as const)('should throw when the update includes %s', (fieldName) => {
    expect(() =>
      assertWorkspaceMemberRecordUpdateIsAllowedOrThrow({
        update: { [fieldName]: 'value' },
      }),
    ).toThrow(CommonQueryRunnerException);

    expect(() =>
      assertWorkspaceMemberRecordUpdateIsAllowedOrThrow({
        update: { [fieldName]: 'value' },
      }),
    ).toThrow(`Cannot update workspaceMember field: ${fieldName}`);
  });

  it('should throw when a blocked field is mixed with allowed fields', () => {
    expect(() =>
      assertWorkspaceMemberRecordUpdateIsAllowedOrThrow({
        update: { name: { firstName: 'Jane' }, deletedAt: null },
      }),
    ).toThrow(CommonQueryRunnerException);
  });

  it('should not throw for standard settings and custom fields', () => {
    expect(() =>
      assertWorkspaceMemberRecordUpdateIsAllowedOrThrow({
        update: {
          name: { firstName: 'Jane', lastName: 'Doe' },
          locale: 'fr-FR',
          customFavoriteColor: 'blue',
        },
      }),
    ).not.toThrow();
  });
});
