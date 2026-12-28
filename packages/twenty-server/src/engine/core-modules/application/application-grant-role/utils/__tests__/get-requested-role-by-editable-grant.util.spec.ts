import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';

import { getRequestedRoleByEditableGrant } from 'src/engine/core-modules/application/application-grant-role/utils/get-requested-role-by-editable-grant.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

const CUSTOM_APPLICATION = '7b1f3a52-0c4e-4d0a-9d0b-6f3f1f9b8a01';
const APPLICATION = '2f6c1c1e-6f0a-4c43-8f0e-0a5c3b7d9e02';

const getRequestedRoles = (overrides: Partial<FlatApplication> = {}) =>
  getRequestedRoleByEditableGrant({
    flatApplicationMaps: {
      byId: {
        'app-id': {
          id: 'app-id',
          universalIdentifier: APPLICATION,
          sourceType: ApplicationRegistrationSourceType.TARBALL,
          requestedRoleId: 'requested-role-id',
          deletedAt: null,
          ...overrides,
        } as FlatApplication,
      },
      idByUniversalIdentifier: {},
    },
    flatRoleMaps: {
      universalIdentifierById: { 'requested-role-id': 'requested-role' },
    },
    workspaceCustomApplicationUniversalIdentifier: CUSTOM_APPLICATION,
  });

describe('getRequestedRoleByEditableGrant', () => {
  it('maps the grant of a marketplace app to the role it requests', () => {
    expect(getRequestedRoles()).toEqual({
      [getApplicationGrantRoleUniversalIdentifier({
        grantedApplicationUniversalIdentifier: APPLICATION,
        workspaceCustomApplicationUniversalIdentifier: CUSTOM_APPLICATION,
      })]: 'requested-role',
    });
  });

  it.each<[string, Partial<FlatApplication>]>([
    ['is LOCAL', { sourceType: ApplicationRegistrationSourceType.LOCAL }],
    [
      'is the workspace custom app',
      { universalIdentifier: CUSTOM_APPLICATION },
    ],
    ['is deleted', { deletedAt: new Date() }],
    ['requests no role', { requestedRoleId: null }],
    ['requests an unknown role', { requestedRoleId: 'unknown-role-id' }],
  ])('leaves out an app that %s', (_reason, overrides) => {
    expect(getRequestedRoles(overrides)).toEqual({});
  });
});
