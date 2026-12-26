import { type RoleManifest } from 'twenty-shared/application';
import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

import { isDraftRoleDirty } from '@/settings/roles/role/utils/isDraftRoleDirty';

const RULE = {
  universalIdentifier: 'rule',
  canReadRecords: true,
  predicates: [
    {
      universalIdentifier: 'predicate',
      fieldUniversalIdentifier: 'name',
      operand: RowLevelPermissionPredicateOperand.IS_EMPTY,
    },
  ],
};

const SAVED_ROLE: RoleManifest = {
  universalIdentifier: 'role',
  label: 'Sales',
  permissionFlagUniversalIdentifiers: ['workflows', 'api-keys'],
  recordsPermissions: {
    canReadAllRecords: true,
    objects: [
      {
        objectUniversalIdentifier: 'person',
        canUpdateAllRecords: false,
        unreadableFields: ['email', 'city'],
      },
      {
        objectUniversalIdentifier: 'company',
        rowLevelRecordsPermissions: [RULE],
      },
    ],
  },
};

const [PERSON, COMPANY] = SAVED_ROLE.recordsPermissions.objects;

const isDirtyWithObjects = (
  objects: RoleManifest['recordsPermissions']['objects'],
) =>
  isDraftRoleDirty({
    draftRole: {
      ...SAVED_ROLE,
      recordsPermissions: { ...SAVED_ROLE.recordsPermissions, objects },
    },
    savedRole: SAVED_ROLE,
  });

describe('isDraftRoleDirty', () => {
  it('should treat a role that was never saved as changed', () => {
    expect(
      isDraftRoleDirty({ draftRole: SAVED_ROLE, savedRole: undefined }),
    ).toBe(true);
  });

  it('should ignore the order and the empty entries an undone edit leaves', () => {
    expect(
      isDraftRoleDirty({
        draftRole: {
          ...SAVED_ROLE,
          permissionFlagUniversalIdentifiers: ['api-keys', 'workflows'],
          applicationPermissions: [],
        },
        savedRole: SAVED_ROLE,
      }),
    ).toBe(false);
    expect(
      isDirtyWithObjects([
        { ...COMPANY, unreadableFields: [] },
        { objectUniversalIdentifier: 'note', uneditableFields: [] },
        { ...PERSON, unreadableFields: ['city', 'email'] },
      ]),
    ).toBe(false);
  });

  it('should ignore a rule without a condition, which would restrict nothing', () => {
    expect(
      isDirtyWithObjects([
        PERSON,
        {
          ...COMPANY,
          rowLevelRecordsPermissions: [
            RULE,
            { universalIdentifier: 'unfinished-rule', canReadRecords: true },
          ],
        },
      ]),
    ).toBe(false);
  });

  it('should ignore the null properties the conditions editor writes', () => {
    expect(
      isDirtyWithObjects([
        PERSON,
        {
          ...COMPANY,
          rowLevelRecordsPermissions: [
            {
              ...RULE,
              predicates: RULE.predicates.map((predicate) => ({
                ...predicate,
                value: null,
                subFieldName: null,
              })),
            },
          ],
        },
      ]),
    ).toBe(false);
  });

  it('should see a changed operation, field, rule or override', () => {
    expect(
      isDirtyWithObjects([{ ...PERSON, canUpdateAllRecords: true }, COMPANY]),
    ).toBe(true);
    expect(
      isDirtyWithObjects([{ ...PERSON, unreadableFields: ['email'] }, COMPANY]),
    ).toBe(true);
    expect(
      isDirtyWithObjects([
        PERSON,
        {
          ...COMPANY,
          rowLevelRecordsPermissions: [{ ...RULE, canUpdateRecords: true }],
        },
      ]),
    ).toBe(true);
    expect(isDirtyWithObjects([PERSON])).toBe(true);
  });
});
