import { type EachTestingContext } from 'twenty-shared/testing';

import { EMPTY_GRANT_ROLE_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/empty-grant-role-permissions.constant';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { compareApplicationGrantRoleObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/compare-application-grant-role-object-permission.util';

const COMPANY = 'company-universal-identifier';

type ReadPermissions = {
  canReadAllObjectRecords: boolean;
  companyCanReadObjectRecords: boolean | null;
};

const buildPermissions = ({
  canReadAllObjectRecords,
  companyCanReadObjectRecords,
}: ReadPermissions): GrantRolePermissions => ({
  ...EMPTY_GRANT_ROLE_PERMISSIONS,
  role: { ...EMPTY_GRANT_ROLE_PERMISSIONS.role, canReadAllObjectRecords },
  objectPermissions: [
    {
      objectMetadataUniversalIdentifier: COMPANY,
      canReadObjectRecords: companyCanReadObjectRecords,
      canCreateObjectRecords: null,
      canUpdateObjectRecords: null,
      canSoftDeleteObjectRecords: null,
      canDestroyObjectRecords: null,
    },
  ],
});

type CompareTestContext = {
  requested: ReadPermissions;
  grant: ReadPermissions;
  isOwnObject?: boolean;
  expected: { isPending: boolean; valueWithoutPending: boolean | null };
};

const testCases: EachTestingContext<CompareTestContext>[] = [
  {
    title: 'the same value on both sides is kept and not pending',
    context: {
      requested: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: true,
      },
      grant: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: true,
      },
      expected: { isPending: false, valueWithoutPending: true },
    },
  },
  {
    title: 'unset on both sides under an off role column stays unset',
    context: {
      requested: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: null,
      },
      grant: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: null,
      },
      expected: { isPending: false, valueWithoutPending: null },
    },
  },
  {
    title:
      'an explicit widening is pending and inherits the off role column meanwhile',
    context: {
      requested: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: true,
      },
      grant: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: null,
      },
      expected: { isPending: true, valueWithoutPending: null },
    },
  },
  {
    title:
      'a refusal dropped under a granted role column is pending and kept explicitly',
    context: {
      requested: {
        canReadAllObjectRecords: true,
        companyCanReadObjectRecords: null,
      },
      grant: {
        canReadAllObjectRecords: true,
        companyCanReadObjectRecords: false,
      },
      expected: { isPending: true, valueWithoutPending: false },
    },
  },
  {
    title:
      'an unset value under a pending role column is shown through the role column',
    context: {
      requested: {
        canReadAllObjectRecords: true,
        companyCanReadObjectRecords: null,
      },
      grant: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: null,
      },
      expected: { isPending: false, valueWithoutPending: null },
    },
  },
  {
    title:
      'an unset value under a pending role column keeps what the grant already gives',
    context: {
      requested: {
        canReadAllObjectRecords: true,
        companyCanReadObjectRecords: null,
      },
      grant: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: true,
      },
      expected: { isPending: false, valueWithoutPending: true },
    },
  },
  {
    title: 'a narrowing applies right away',
    context: {
      requested: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: false,
      },
      grant: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: true,
      },
      expected: { isPending: false, valueWithoutPending: false },
    },
  },
  {
    title: 'an own object widening applies right away',
    context: {
      requested: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: true,
      },
      grant: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: null,
      },
      isOwnObject: true,
      expected: { isPending: false, valueWithoutPending: true },
    },
  },
  {
    title:
      'an own object keeps what a pending role column gives it, explicitly',
    context: {
      requested: {
        canReadAllObjectRecords: true,
        companyCanReadObjectRecords: null,
      },
      grant: {
        canReadAllObjectRecords: false,
        companyCanReadObjectRecords: null,
      },
      isOwnObject: true,
      expected: { isPending: false, valueWithoutPending: true },
    },
  },
];

const roleWithRead = (canReadAllObjectRecords: boolean) => ({
  ...EMPTY_GRANT_ROLE_PERMISSIONS.role,
  canReadAllObjectRecords,
});

describe('compareApplicationGrantRoleObjectPermission', () => {
  it.each(testCases)(
    'compares the read column: $title',
    ({ context: { requested, grant, isOwnObject = false, expected } }) => {
      const isRoleColumnPending =
        requested.canReadAllObjectRecords && !grant.canReadAllObjectRecords;

      const { pendingObjectPermission, objectPermissionWithoutPending } =
        compareApplicationGrantRoleObjectPermission({
          comparison: {
            requestedPermissions: buildPermissions(requested),
            grantPermissions: buildPermissions(grant),
            ownObjectUniversalIdentifiers: new Set(
              isOwnObject ? [COMPANY] : [],
            ),
          },
          pendingRole: roleWithRead(isRoleColumnPending),
          roleWithoutPending: roleWithRead(
            requested.canReadAllObjectRecords && !isRoleColumnPending,
          ),
          objectUniversalIdentifier: COMPANY,
        });

      expect({
        isPending: pendingObjectPermission.canReadObjectRecords,
        valueWithoutPending:
          objectPermissionWithoutPending.canReadObjectRecords,
      }).toEqual(expected);
    },
  );

  it('compares each column of an object on its own', () => {
    const companyPermission = (
      values: Pick<
        GrantRolePermissions['objectPermissions'][number],
        | 'canReadObjectRecords'
        | 'canUpdateObjectRecords'
        | 'canDestroyObjectRecords'
      >,
    ): GrantRolePermissions => ({
      ...EMPTY_GRANT_ROLE_PERMISSIONS,
      objectPermissions: [
        {
          objectMetadataUniversalIdentifier: COMPANY,
          canCreateObjectRecords: null,
          canSoftDeleteObjectRecords: null,
          ...values,
        },
      ],
    });

    expect(
      compareApplicationGrantRoleObjectPermission({
        comparison: {
          requestedPermissions: companyPermission({
            canReadObjectRecords: true,
            canUpdateObjectRecords: true,
            canDestroyObjectRecords: false,
          }),
          grantPermissions: companyPermission({
            canReadObjectRecords: true,
            canUpdateObjectRecords: false,
            canDestroyObjectRecords: true,
          }),
          ownObjectUniversalIdentifiers: new Set(),
        },
        pendingRole: EMPTY_GRANT_ROLE_PERMISSIONS.role,
        roleWithoutPending: EMPTY_GRANT_ROLE_PERMISSIONS.role,
        objectUniversalIdentifier: COMPANY,
      }),
    ).toEqual({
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
    });
  });
});
