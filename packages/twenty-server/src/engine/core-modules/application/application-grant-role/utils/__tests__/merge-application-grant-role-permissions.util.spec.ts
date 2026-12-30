import {
  type DeclaredRoleGrants,
  isGranted,
  resolveEffectiveGrants,
  type RolePermissionGrants,
} from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  PermissionFlagType,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';

import { mergeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/merge-application-grant-role-permissions.util';

const COMPANY = 'company-universal-identifier';
const PERSON = 'person-universal-identifier';
const CUSTOM_PET = 'custom-pet-universal-identifier';
const OWN_INVOICE = 'own-invoice-universal-identifier';
const OWN_APP = 'own-application-universal-identifier';

const canRead = (
  grants: RolePermissionGrants,
  objectUniversalIdentifier?: string,
) =>
  isGranted({
    effectiveGrants: resolveEffectiveGrants({ grants }),
    grant: objectUniversalIdentifier
      ? {
          type: 'OBJECT_RECORDS',
          objectUniversalIdentifier,
          action: 'canReadAllRecords',
        }
      : { type: 'ALL_OBJECT_RECORDS', action: 'canReadAllRecords' },
  });

const canUpdateAll = (grants: RolePermissionGrants) =>
  isGranted({
    effectiveGrants: resolveEffectiveGrants({ grants }),
    grant: { type: 'ALL_OBJECT_RECORDS', action: 'canUpdateAllRecords' },
  });

const readObjects = (...objectUniversalIdentifiers: string[]) =>
  objectUniversalIdentifiers.map((objectUniversalIdentifier) => ({
    objectUniversalIdentifier,
    canReadAllRecords: true,
  }));

const merge = ({
  previousRequestedPermissions,
  requestedPermissions,
  grantPermissions,
}: {
  previousRequestedPermissions: DeclaredRoleGrants;
  requestedPermissions: DeclaredRoleGrants;
  grantPermissions: RolePermissionGrants;
}) =>
  mergeApplicationGrantRolePermissions({
    previousRequestedPermissions,
    requestedPermissions,
    grantPermissions,
    ownObjectUniversalIdentifiers: new Set([OWN_INVOICE]),
    ownApplicationUniversalIdentifier: OWN_APP,
  });

describe('mergeApplicationGrantRolePermissions', () => {
  it('keeps what the admin added when the request is unchanged', () => {
    const request = {
      recordsPermissions: { objects: readObjects(COMPANY) },
    };

    const merged = merge({
      previousRequestedPermissions: request,
      requestedPermissions: request,
      grantPermissions: {
        recordsPermissions: {
          canUpdateAllRecords: true,
          objects: readObjects(COMPANY, CUSTOM_PET),
        },
      },
    });

    expect(canRead(merged, COMPANY)).toBe(true);
    expect(canRead(merged, CUSTOM_PET)).toBe(true);
    expect(canUpdateAll(merged)).toBe(true);
  });

  it('removes what the app drops and keeps the admin additions', () => {
    const merged = merge({
      previousRequestedPermissions: {
        recordsPermissions: { objects: readObjects(COMPANY, PERSON) },
      },
      requestedPermissions: {
        recordsPermissions: { objects: readObjects(COMPANY) },
      },
      grantPermissions: {
        recordsPermissions: {
          objects: readObjects(COMPANY, PERSON, CUSTOM_PET),
        },
      },
    });

    expect(canRead(merged, COMPANY)).toBe(true);
    expect(canRead(merged, PERSON)).toBe(false);
    expect(canRead(merged, CUSTOM_PET)).toBe(true);
  });

  it('holds a new request on a workspace object pending but applies it on own objects', () => {
    const merged = merge({
      previousRequestedPermissions: {
        recordsPermissions: { objects: readObjects(COMPANY) },
      },
      requestedPermissions: {
        recordsPermissions: {
          objects: readObjects(COMPANY, PERSON, OWN_INVOICE),
        },
      },
      grantPermissions: {
        recordsPermissions: { objects: readObjects(COMPANY) },
      },
    });

    expect(canRead(merged, PERSON)).toBe(false);
    expect(canRead(merged, OWN_INVOICE)).toBe(true);
  });

  it('removes every object the app reached through a role-wide switch it drops', () => {
    const merged = merge({
      previousRequestedPermissions: {
        recordsPermissions: { canReadAllRecords: true },
      },
      requestedPermissions: {
        recordsPermissions: { objects: readObjects(COMPANY) },
      },
      grantPermissions: {
        recordsPermissions: {
          canReadAllRecords: true,
          objects: readObjects(CUSTOM_PET),
        },
      },
    });

    expect(canRead(merged)).toBe(false);
    expect(canRead(merged, COMPANY)).toBe(true);
    expect(canRead(merged, CUSTOM_PET)).toBe(false);
  });

  it('removes the edit access the admin added on an object the app stops reading', () => {
    const merged = merge({
      previousRequestedPermissions: {
        recordsPermissions: { objects: readObjects(COMPANY) },
      },
      requestedPermissions: {},
      grantPermissions: {
        recordsPermissions: {
          objects: [
            {
              objectUniversalIdentifier: COMPANY,
              canReadAllRecords: true,
              canUpdateAllRecords: true,
            },
          ],
        },
      },
    });

    expect(merged.recordsPermissions?.objects).toEqual([]);
  });

  it('removes the role-wide edit access the admin added when the app stops reading all objects', () => {
    const merged = merge({
      previousRequestedPermissions: {
        recordsPermissions: { canReadAllRecords: true },
      },
      requestedPermissions: {},
      grantPermissions: {
        recordsPermissions: {
          canReadAllRecords: true,
          canUpdateAllRecords: true,
        },
      },
    });

    expect(canRead(merged)).toBe(false);
    expect(canUpdateAll(merged)).toBe(false);
  });

  it('keeps a value the app still requests even if the admin also added it', () => {
    const request = { recordsPermissions: { canReadAllRecords: true } };

    const merged = merge({
      previousRequestedPermissions: request,
      requestedPermissions: request,
      grantPermissions: {
        recordsPermissions: {
          canReadAllRecords: true,
          objects: readObjects(CUSTOM_PET),
        },
      },
    });

    expect(canRead(merged)).toBe(true);
    expect(canRead(merged, CUSTOM_PET)).toBe(true);
  });

  it('gives access to a new own object while the role-wide request is pending', () => {
    const merged = merge({
      previousRequestedPermissions: {},
      requestedPermissions: { recordsPermissions: { canReadAllRecords: true } },
      grantPermissions: { recordsPermissions: { objects: [] } },
    });

    expect(canRead(merged, OWN_INVOICE)).toBe(true);
    expect(canRead(merged, COMPANY)).toBe(false);
    expect(canRead(merged)).toBe(false);
  });

  it('adds no entry for an own object the app does not request', () => {
    const request = {
      recordsPermissions: { objects: readObjects(COMPANY) },
    };

    const merged = merge({
      previousRequestedPermissions: request,
      requestedPermissions: request,
      grantPermissions: request,
    });

    expect(
      merged.recordsPermissions?.objects?.map(
        ({ objectUniversalIdentifier }) => objectUniversalIdentifier,
      ),
    ).toEqual([COMPANY]);
    expect(merged.applicationPermissions).toEqual([]);
  });

  it('keeps an approved action while the broad flag that covers it is pending', () => {
    const workflowRun =
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[
        ItemPermissionFlag.WORKFLOW_RUN
      ];
    const workflows =
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[PermissionFlagType.WORKFLOWS];

    const merged = merge({
      previousRequestedPermissions: {
        permissionFlagUniversalIdentifiers: [workflowRun],
      },
      requestedPermissions: { permissionFlagUniversalIdentifiers: [workflows] },
      grantPermissions: { permissionFlagUniversalIdentifiers: [workflowRun] },
    });

    expect(merged.permissionFlagUniversalIdentifiers).toEqual([workflowRun]);
  });
});
