import { type ApprovedRecordsPermissions } from 'twenty-shared/application';
import { type EachTestingContext } from 'twenty-shared/testing';

import { EMPTY_GRANT_ROLE_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/empty-grant-role-permissions.constant';
import { type ApplicationGrantRoleObjectPermissionComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-object-permission-comparison.type';
import {
  type GrantRoleObjectRecordsPermissions,
  type GrantRolePermissions,
} from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { compareApplicationGrantRoleObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/compare-application-grant-role-object-permission.util';

const COMPANY = 'company-universal-identifier';

type AllRecords = Record<RecordsPermission, boolean>;
type ObjectRecordsPermissions = GrantRoleObjectRecordsPermissions;

type PartialObjectRecordsPermissions = Pick<
  ObjectRecordsPermissions,
  'objectUniversalIdentifier'
> &
  Partial<Omit<ObjectRecordsPermissions, 'objectUniversalIdentifier'>>;

type CompareTestContext = {
  requestedAllRecords?: Partial<AllRecords>;
  requestedObjects?: PartialObjectRecordsPermissions[];
  grantAllRecords?: Partial<AllRecords>;
  grantObjects?: PartialObjectRecordsPermissions[];
  ownObjectUniversalIdentifiers?: string[];
  pendingAllRecords?: Partial<AllRecords>;
  allRecordsWithoutPending?: Partial<AllRecords>;
  objectUniversalIdentifier: string;
  expected: ApplicationGrantRoleObjectPermissionComparison;
};

const buildPendingRecordsPermissions = (
  pendingRecordsPermissions: Partial<ApprovedRecordsPermissions> = {},
): ApprovedRecordsPermissions => ({
  canReadAllRecords: false,
  canCreateAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  ...pendingRecordsPermissions,
});

const buildAllRecords = (allRecords: Partial<AllRecords> = {}): AllRecords => ({
  ...buildPendingRecordsPermissions(),
  ...allRecords,
});

const buildPermissions = (
  allRecords: Partial<AllRecords> | undefined,
  objects: PartialObjectRecordsPermissions[] = [],
): GrantRolePermissions => ({
  ...EMPTY_GRANT_ROLE_PERMISSIONS,
  recordsPermissions: {
    ...buildAllRecords(allRecords),
    objects: objects.map((objectRecordsPermissions) => ({
      canReadAllRecords: null,
      canCreateAllRecords: null,
      canUpdateAllRecords: null,
      canSoftDeleteAllRecords: null,
      canDestroyAllRecords: null,
      ...objectRecordsPermissions,
    })),
  },
});

const testCases: EachTestingContext<CompareTestContext>[] = [
  {
    title: 'the same value on both sides is kept and not pending',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
        },
      ],
      grantObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
        },
      ],
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions(),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: null,
        },
      },
    },
  },
  {
    title:
      'an explicit widening is pending and inherits the off role column meanwhile',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
        },
      ],
      grantObjects: [{ objectUniversalIdentifier: COMPANY }],
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions({
          canReadAllRecords: true,
        }),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: null,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: null,
        },
      },
    },
  },
  {
    title:
      'a refusal removed under a granted role column is pending and kept explicitly',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedAllRecords: { canReadAllRecords: true },
      grantAllRecords: { canReadAllRecords: true },
      grantObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: false,
        },
      ],
      allRecordsWithoutPending: { canReadAllRecords: true },
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions({
          canReadAllRecords: true,
        }),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: false,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: null,
        },
      },
    },
  },
  {
    title:
      'an unset value under a pending role column is shown through the role column',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedAllRecords: { canReadAllRecords: true },
      requestedObjects: [{ objectUniversalIdentifier: COMPANY }],
      pendingAllRecords: { canReadAllRecords: true },
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions(),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: null,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: null,
        },
      },
    },
  },
  {
    title:
      'an unset value under a pending role column keeps what the grant already gives',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedAllRecords: { canReadAllRecords: true },
      requestedObjects: [{ objectUniversalIdentifier: COMPANY }],
      grantObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
        },
      ],
      pendingAllRecords: { canReadAllRecords: true },
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions(),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: null,
        },
      },
    },
  },
  {
    title: 'a narrowing applies right away',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: false,
        },
      ],
      grantObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
        },
      ],
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions(),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: false,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: null,
        },
      },
    },
  },
  {
    title: 'an own object widening applies right away',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
        },
      ],
      grantObjects: [{ objectUniversalIdentifier: COMPANY }],
      ownObjectUniversalIdentifiers: [COMPANY],
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions(),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: null,
        },
      },
    },
  },
  {
    title:
      'an own object keeps what a pending role column gives it, explicitly',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedAllRecords: { canReadAllRecords: true },
      requestedObjects: [{ objectUniversalIdentifier: COMPANY }],
      ownObjectUniversalIdentifiers: [COMPANY],
      pendingAllRecords: { canReadAllRecords: true },
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions(),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: null,
        },
      },
    },
  },
  {
    title: 'each column of an object is compared on its own',
    context: {
      objectUniversalIdentifier: COMPANY,
      requestedObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
          canUpdateAllRecords: true,
          canDestroyAllRecords: false,
        },
      ],
      grantObjects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
          canUpdateAllRecords: false,
          canDestroyAllRecords: true,
        },
      ],
      expected: {
        pendingRecordsPermissions: buildPendingRecordsPermissions({
          canUpdateAllRecords: true,
        }),
        objectRecordsPermissionsWithoutPending: {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
          canCreateAllRecords: null,
          canUpdateAllRecords: null,
          canSoftDeleteAllRecords: null,
          canDestroyAllRecords: false,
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
        requestedAllRecords,
        requestedObjects,
        grantAllRecords,
        grantObjects,
        ownObjectUniversalIdentifiers = [],
        pendingAllRecords,
        allRecordsWithoutPending,
        objectUniversalIdentifier,
        expected,
      },
    }) => {
      expect(
        compareApplicationGrantRoleObjectPermission({
          comparison: {
            requestedPermissions: buildPermissions(
              requestedAllRecords,
              requestedObjects,
            ),
            grantPermissions: buildPermissions(grantAllRecords, grantObjects),
            ownObjectUniversalIdentifiers: new Set(
              ownObjectUniversalIdentifiers,
            ),
          },
          pendingAllRecords: buildAllRecords(pendingAllRecords),
          allRecordsWithoutPending: buildAllRecords(allRecordsWithoutPending),
          objectUniversalIdentifier,
        }),
      ).toEqual(expected);
    },
  );
});
