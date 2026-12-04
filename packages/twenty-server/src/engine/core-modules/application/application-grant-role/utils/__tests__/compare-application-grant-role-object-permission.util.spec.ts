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

type PartialObjectPermission = Pick<
  ObjectPermission,
  'objectMetadataUniversalIdentifier'
> &
  Partial<ObjectPermissionValues>;

type CompareTestContext = {
  requestedRole?: Partial<Role>;
  requestedObjectPermissions?: PartialObjectPermission[];
  grantRole?: Partial<Role>;
  grantObjectPermissions?: PartialObjectPermission[];
  ownObjectUniversalIdentifiers?: string[];
  pendingRole?: Partial<Role>;
  roleWithoutPending?: Partial<Role>;
  objectUniversalIdentifier: string;
  expected: ApplicationGrantRoleObjectPermissionComparison;
};

const buildRole = (role: Partial<Role> = {}): Role => ({
  ...EMPTY_GRANT_ROLE_PERMISSIONS.role,
  ...role,
});

const buildPermissions = (
  role: Partial<Role> | undefined,
  objectPermissions: PartialObjectPermission[] = [],
): GrantRolePermissions => ({
  ...EMPTY_GRANT_ROLE_PERMISSIONS,
  role: buildRole(role),
  objectPermissions: objectPermissions.map((objectPermission) => ({
    canReadObjectRecords: null,
    canCreateObjectRecords: null,
    canUpdateObjectRecords: null,
    canSoftDeleteObjectRecords: null,
    canDestroyObjectRecords: null,
    ...objectPermission,
  })),
});

const testCases: EachTestingContext<CompareTestContext>[] = [
  {
    title: 'the same value on both sides is kept and not pending',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
        },
      ],
      grantObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
        },
      ],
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
      objectUniversalIdentifier: COMPANY,
      requestedObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
        },
      ],
      grantObjectPermissions: [{ objectMetadataUniversalIdentifier: COMPANY }],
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
      objectUniversalIdentifier: COMPANY,
      requestedRole: { canReadAllObjectRecords: true },
      grantRole: { canReadAllObjectRecords: true },
      grantObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
        },
      ],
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
      objectUniversalIdentifier: COMPANY,
      requestedRole: { canReadAllObjectRecords: true },
      requestedObjectPermissions: [
        { objectMetadataUniversalIdentifier: COMPANY },
      ],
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
      objectUniversalIdentifier: COMPANY,
      requestedRole: { canReadAllObjectRecords: true },
      requestedObjectPermissions: [
        { objectMetadataUniversalIdentifier: COMPANY },
      ],
      grantObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
        },
      ],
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
      objectUniversalIdentifier: COMPANY,
      requestedObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: false,
        },
      ],
      grantObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
        },
      ],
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
      objectUniversalIdentifier: COMPANY,
      requestedObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
        },
      ],
      grantObjectPermissions: [{ objectMetadataUniversalIdentifier: COMPANY }],
      ownObjectUniversalIdentifiers: [COMPANY],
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
      objectUniversalIdentifier: COMPANY,
      requestedRole: { canReadAllObjectRecords: true },
      requestedObjectPermissions: [
        { objectMetadataUniversalIdentifier: COMPANY },
      ],
      ownObjectUniversalIdentifiers: [COMPANY],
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
      objectUniversalIdentifier: COMPANY,
      requestedObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canUpdateObjectRecords: true,
          canDestroyObjectRecords: false,
        },
      ],
      grantObjectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canReadObjectRecords: true,
          canUpdateObjectRecords: false,
          canDestroyObjectRecords: true,
        },
      ],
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
        requestedObjectPermissions,
        grantRole,
        grantObjectPermissions,
        ownObjectUniversalIdentifiers = [],
        pendingRole,
        roleWithoutPending,
        objectUniversalIdentifier,
        expected,
      },
    }) => {
      expect(
        compareApplicationGrantRoleObjectPermission({
          comparison: {
            requestedPermissions: buildPermissions(
              requestedRole,
              requestedObjectPermissions,
            ),
            grantPermissions: buildPermissions(
              grantRole,
              grantObjectPermissions,
            ),
            ownObjectUniversalIdentifiers: new Set(
              ownObjectUniversalIdentifiers,
            ),
          },
          pendingRole: buildRole(pendingRole),
          roleWithoutPending: buildRole(roleWithoutPending),
          objectUniversalIdentifier,
        }),
      ).toEqual(expected);
    },
  );
});
