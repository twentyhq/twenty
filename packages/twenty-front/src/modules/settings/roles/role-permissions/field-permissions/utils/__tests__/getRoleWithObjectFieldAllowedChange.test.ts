import { type RoleManifest } from 'twenty-shared/application';

import { getRoleWithObjectFieldAllowedChange } from '@/settings/roles/role-permissions/field-permissions/utils/getRoleWithObjectFieldAllowedChange';

const ROLE: RoleManifest = {
  universalIdentifier: 'role',
  label: 'Sales',
  recordsPermissions: { canReadAllRecords: true, objects: [] },
};

const COMPANY_PEOPLE = {
  objectUniversalIdentifier: 'company',
  fieldUniversalIdentifier: 'people',
};
const PERSON_COMPANY = {
  objectUniversalIdentifier: 'person',
  fieldUniversalIdentifier: 'company',
};

const changeField = (change: {
  role: RoleManifest;
  mode: 'read' | 'update';
  isAllowed: boolean;
}) =>
  getRoleWithObjectFieldAllowedChange({
    objectField: COMPANY_PEOPLE,
    inverseObjectField: PERSON_COMPANY,
    ...change,
  });

describe('getRoleWithObjectFieldAllowedChange', () => {
  it('should remove edit along with read, on both sides of the relation', () => {
    expect(
      changeField({ role: ROLE, mode: 'read', isAllowed: false })
        .recordsPermissions.objects,
    ).toEqual([
      {
        objectUniversalIdentifier: 'company',
        unreadableFields: ['people'],
        uneditableFields: ['people'],
      },
      {
        objectUniversalIdentifier: 'person',
        unreadableFields: ['company'],
        uneditableFields: ['company'],
      },
    ]);
  });

  it('should leave edit removed when read is given back', () => {
    const role = changeField({ role: ROLE, mode: 'read', isAllowed: false });

    expect(
      changeField({ role, mode: 'read', isAllowed: true }).recordsPermissions
        .objects[0],
    ).toEqual({
      objectUniversalIdentifier: 'company',
      unreadableFields: [],
      uneditableFields: ['people'],
    });
  });

  it('should restrict one field only without an inverse field', () => {
    expect(
      getRoleWithObjectFieldAllowedChange({
        role: ROLE,
        objectField: COMPANY_PEOPLE,
        inverseObjectField: undefined,
        mode: 'update',
        isAllowed: false,
      }).recordsPermissions.objects,
    ).toEqual([
      {
        objectUniversalIdentifier: 'company',
        unreadableFields: [],
        uneditableFields: ['people'],
      },
    ]);
  });
});
