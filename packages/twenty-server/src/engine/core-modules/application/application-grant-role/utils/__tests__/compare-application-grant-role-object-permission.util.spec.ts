import { type EachTestingContext } from 'twenty-shared/testing';

import { EMPTY_GRANT_ROLE_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/empty-grant-role-permissions.constant';
import { type ApplicationGrantRoleObjectPermissionComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-object-permission-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { compareApplicationGrantRoleObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/compare-application-grant-role-object-permission.util';

const COMPANY = 'company-universal-identifier';

type Role = GrantRolePermissions['role'];
type ObjectPermission = GrantRolePermissions['objectPermissions'][number];
type ObjectPermissionValues = Omit<
  ObjectPermission,
  'objectMetadataUniversalIdentifier'
>;

type CompareTestContext = {
  requestedRole?: Partial<Role>;
  // Undefined means the role has no row for the company
  requestedCompanyPermission?: Partial<ObjectPermissionValues>;
  grantRole?: Partial<Role>;
  grantCompanyPermission?: Partial<ObjectPermissionValues>;
  isOwnObject?: boolean;
  pendingRole?: Partial<Role>;
  roleWithoutPending?: Partial<Role>;
  expected: ApplicationGrantRoleObjectPermissionComparison;
};

const buildRole = (role: Partial<Role> = {}): Role => ({
  ...EMPTY_GRANT_ROLE_PERMISSIONS.role,
  ...role,
});

const buildPermissions = (
  role: Partial<Role> | undefined,
  companyPermission: Partial<ObjectPermissionValues> | undefined,
): GrantRolePermissions => ({
  ...EMPTY_GRANT_ROLE_PERMISSIONS,
  role: buildRole(role),
  objectPermissions:
    companyPermission === undefined
      ? []
      : [
          {
            objectMetadataUniversalIdentifier: COMPANY,
            canReadObjectRecords: null,
            canCreateObjectRecords: null,
            canUpdateObjectRecords: null,
            canSoftDeleteObjectRecords: null,
            canDestroyObjectRecords: null,
            ...companyPermission,
          },
        ],
});

const testCases: EachTestingContext<CompareTestContext>[] = [
  {
    title: 'the same value on both sides is kept and not pending',
    context: {
      requestedCompanyPermission: { canReadObjectRecords: true },
      grantCompanyPermission: { canReadObjectRecords: true },
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: null,
        },
      },
    },
  },
  {
    title:
      'an explicit widening is pending and inherits the off role column meanwhile',
    context: {
      requestedCompanyPermission: { canReadObjectRecords: true },
      grantCompanyPermission: {},
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: null,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: null,
        },
      },
    },
  },
  {
    title:
      'a refusal removed under a granted role column is pending and kept explicitly',
    context: {
      requestedRole: { canReadAllObjectRecords: true },
      grantRole: { canReadAllObjectRecords: true },
      grantCompanyPermission: { canReadObjectRecords: false },
      roleWithoutPending: { canReadAllObjectRecords: true },
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: null,
        },
      },
    },
  },
  {
    title:
      'an unset value under a pending role column is shown through the role column',
    context: {
      requestedRole: { canReadAllObjectRecords: true },
      requestedCompanyPermission: {},
      pendingRole: { canReadAllObjectRecords: true },
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: null,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: null,
        },
      },
    },
  },
  {
    title:
      'an unset value under a pending role column keeps what the grant already gives',
    context: {
      requestedRole: { canReadAllObjectRecords: true },
      requestedCompanyPermission: {},
      grantCompanyPermission: { canReadObjectRecords: true },
      pendingRole: { canReadAllObjectRecords: true },
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: null,
        },
      },
    },
  },
  {
    title: 'a narrowing applies right away',
    context: {
      requestedCompanyPermission: { canReadObjectRecords: false },
      grantCompanyPermission: { canReadObjectRecords: true },
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: null,
        },
      },
    },
  },
  {
    title: 'an own object widening applies right away',
    context: {
      requestedCompanyPermission: { canReadObjectRecords: true },
      grantCompanyPermission: {},
      isOwnObject: true,
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: null,
        },
      },
    },
  },
  {
    title:
      'an own object keeps what a pending role column gives it, explicitly',
    context: {
      requestedRole: { canReadAllObjectRecords: true },
      requestedCompanyPermission: {},
      isOwnObject: true,
      pendingRole: { canReadAllObjectRecords: true },
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: null,
        },
      },
    },
  },
  {
    title: 'each column of an object is compared on its own',
    context: {
      requestedCompanyPermission: {
        canReadObjectRecords: true,
        canUpdateObjectRecords: true,
        canDestroyObjectRecords: false,
      },
      grantCompanyPermission: {
        canReadObjectRecords: true,
        canUpdateObjectRecords: false,
        canDestroyObjectRecords: true,
      },
      expected: {
        pendingObjectPermission: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
          canCreateObjectRecords: false,
          canUpdateObjectRecords: true,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        objectPermissionWithoutPending: {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canCreateObjectRecords: null,
          canUpdateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          canDestroyObjectRecords: false,
        },
      },
    },
  },
];

describe('compareApplicationGrantRoleObjectPermission', () => {
  it.each(testCases)(
    '$title',
    ({
      context: {
        requestedRole,
        requestedCompanyPermission,
        grantRole,
        grantCompanyPermission,
        isOwnObject = false,
        pendingRole,
        roleWithoutPending,
        expected,
      },
    }) => {
      expect(
        compareApplicationGrantRoleObjectPermission({
          comparison: {
            requestedPermissions: buildPermissions(
              requestedRole,
              requestedCompanyPermission,
            ),
            grantPermissions: buildPermissions(
              grantRole,
              grantCompanyPermission,
            ),
            ownObjectUniversalIdentifiers: new Set(
              isOwnObject ? [COMPANY] : [],
            ),
          },
          pendingRole: buildRole(pendingRole),
          roleWithoutPending: buildRole(roleWithoutPending),
          objectUniversalIdentifier: COMPANY,
        }),
      ).toEqual(expected);
    },
  );
});
