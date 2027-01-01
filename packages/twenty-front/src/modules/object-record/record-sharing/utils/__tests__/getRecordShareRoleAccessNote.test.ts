import { isDefined } from 'twenty-shared/utils';

import { RecordSharePrincipalType } from '~/generated-metadata/graphql';

import { getRecordShareRoleAccessNote } from '@/object-record/record-sharing/utils/getRecordShareRoleAccessNote';

const OBJECT_LABEL_PLURAL = 'Opportunities';

const getNote = (principalRole: { canRead: boolean | null } | undefined) =>
  getRecordShareRoleAccessNote({
    share: {
      principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
      principalId: 'alice-member',
      principalRoleId: 'sales-role',
    },
    roles: isDefined(principalRole)
      ? [{ id: 'sales-role', label: 'Sales', ...principalRole }]
      : [],
    objectLabelPlural: OBJECT_LABEL_PLURAL,
  });

describe('getRecordShareRoleAccessNote', () => {
  it('should say nothing when the role of the recipient is unknown', () => {
    expect(getNote(undefined)).toBeUndefined();
  });

  it('should say nothing when the access of the role is unknown', () => {
    expect(getNote({ canRead: null })).toBeUndefined();
  });

  it('should tell that a grant reaches beyond the role of its recipient', () => {
    expect(getNote({ canRead: false })).toBe(
      "Gets this record only: their role can't access Opportunities",
    );
  });

  it('should find the role itself when the record is shared with a role', () => {
    expect(
      getRecordShareRoleAccessNote({
        share: {
          principalType: RecordSharePrincipalType.ROLE,
          principalId: 'sales-role',
          principalRoleId: null,
        },
        roles: [{ id: 'sales-role', label: 'Sales', canRead: false }],
        objectLabelPlural: OBJECT_LABEL_PLURAL,
      }),
    ).toBe("Gets this record only: their role can't access Opportunities");
  });

  it('should say nothing when the role can already access the object', () => {
    expect(getNote({ canRead: true })).toBeUndefined();
  });
});
