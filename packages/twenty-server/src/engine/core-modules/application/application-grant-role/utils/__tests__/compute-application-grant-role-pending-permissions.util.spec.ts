import { type EachTestingContext } from 'twenty-shared/testing';

import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { computeApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-pending-permissions.util';
import { computeApprovedApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-approved-application-grant-role-permissions.util';

const COMPANY = 'company-universal-identifier';
const PERSON = 'person-universal-identifier';
const OWN_INVOICE = 'own-invoice-universal-identifier';
const WORKFLOWS_FLAG = 'workflows-flag-universal-identifier';
const AI_FLAG = 'ai-flag-universal-identifier';

const OWN_OBJECTS = new Set([OWN_INVOICE]);

type ObjectPermissionValues = Partial<
  Record<ObjectPermissionColumn, boolean | null>
>;

const objectPermission = (
  objectMetadataUniversalIdentifier: string,
  values: ObjectPermissionValues = {},
): GrantRolePermissions['objectPermissions'][number] => ({
  objectMetadataUniversalIdentifier,
  canReadObjectRecords: null,
  canCreateObjectRecords: null,
  canUpdateObjectRecords: null,
  canSoftDeleteObjectRecords: null,
  canDestroyObjectRecords: null,
  ...values,
});

const pendingObjectPermission = (
  objectMetadataUniversalIdentifier: string,
  pendingColumns: ObjectPermissionColumn[],
): GrantRolePermissions['objectPermissions'][number] => ({
  objectMetadataUniversalIdentifier,
  canReadObjectRecords: pendingColumns.includes('canReadObjectRecords'),
  canCreateObjectRecords: pendingColumns.includes('canCreateObjectRecords'),
  canUpdateObjectRecords: pendingColumns.includes('canUpdateObjectRecords'),
  canSoftDeleteObjectRecords: pendingColumns.includes(
    'canSoftDeleteObjectRecords',
  ),
  canDestroyObjectRecords: pendingColumns.includes('canDestroyObjectRecords'),
});

const buildPermissions = ({
  role = {},
  objectPermissions = [],
  permissionFlagUniversalIdentifiers = [],
}: {
  role?: Partial<GrantRolePermissions['role']>;
  objectPermissions?: GrantRolePermissions['objectPermissions'];
  permissionFlagUniversalIdentifiers?: string[];
}): GrantRolePermissions => ({
  role: {
    canReadAllObjectRecords: false,
    canCreateAllObjectRecords: false,
    canUpdateAllObjectRecords: false,
    canSoftDeleteAllObjectRecords: false,
    canDestroyAllObjectRecords: false,
    canUpdateAllSettings: false,
    canAccessAllTools: false,
    canAccessAllAgentChatChannels: false,
    ...role,
  },
  objectPermissions,
  permissionFlagUniversalIdentifiers,
});

const NOTHING_PENDING = buildPermissions({});

type GrantTestContext = {
  requestedPermissions: GrantRolePermissions;
  grantPermissions: GrantRolePermissions;
  expectedPendingPermissions: GrantRolePermissions;
  expectedApprovedPermissions: GrantRolePermissions;
};

const testCases: EachTestingContext<GrantTestContext>[] = [
  {
    title: 'the same request leaves nothing pending and keeps the grant',
    context: {
      requestedPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, { canUpdateObjectRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, { canUpdateObjectRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, { canUpdateObjectRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    },
  },
  {
    title: 'turning on an "all objects" switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
      }),
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(OWN_INVOICE, { canReadObjectRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'each settings switch turned on is pending',
    context: {
      requestedPermissions: buildPermissions({
        role: {
          canUpdateAllSettings: true,
          canAccessAllTools: true,
          canAccessAllAgentChatChannels: true,
        },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPermissions({
        role: {
          canUpdateAllSettings: true,
          canAccessAllTools: true,
          canAccessAllAgentChatChannels: true,
        },
      }),
      expectedApprovedPermissions: buildPermissions({}),
    },
  },
  {
    title:
      'each wider action on an object the application does not declare is pending',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, {
            canReadObjectRecords: true,
            canCreateObjectRecords: true,
            canUpdateObjectRecords: true,
            canSoftDeleteObjectRecords: true,
            canDestroyObjectRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: true }),
        ],
      }),
      expectedPendingPermissions: buildPermissions({
        objectPermissions: [
          pendingObjectPermission(COMPANY, [
            'canCreateObjectRecords',
            'canUpdateObjectRecords',
            'canSoftDeleteObjectRecords',
            'canDestroyObjectRecords',
          ]),
        ],
      }),
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: true }),
        ],
      }),
    },
  },
  {
    title:
      'an object value inheriting a pending switch is only listed under the switch',
    context: {
      requestedPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, { canUpdateObjectRecords: true }),
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [
          pendingObjectPermission(COMPANY, ['canUpdateObjectRecords']),
        ],
      }),
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY),
          objectPermission(OWN_INVOICE, { canReadObjectRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'dropping an explicit refusal under a granted switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: false }),
        ],
      }),
      expectedPendingPermissions: buildPermissions({
        objectPermissions: [
          pendingObjectPermission(COMPANY, ['canReadObjectRecords']),
        ],
      }),
      expectedApprovedPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: false }),
        ],
      }),
    },
  },
  {
    title: 'an object value the grant covers through its switch is not pending',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: true }),
        ],
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'access to the application own objects follows the request',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(OWN_INVOICE, {
            canReadObjectRecords: true,
            canUpdateObjectRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(OWN_INVOICE, {
            canReadObjectRecords: true,
            canUpdateObjectRecords: true,
          }),
        ],
      }),
    },
  },
  {
    title: 'own objects keep what a pending switch gives them, and only that',
    context: {
      requestedPermissions: buildPermissions({
        role: {
          canReadAllObjectRecords: true,
          canUpdateAllObjectRecords: true,
        },
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
      }),
      expectedPendingPermissions: buildPermissions({
        role: { canUpdateAllObjectRecords: true },
      }),
      expectedApprovedPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [
          objectPermission(OWN_INVOICE, { canUpdateObjectRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'a new permission flag is pending',
    context: {
      requestedPermissions: buildPermissions({
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG, AI_FLAG],
      }),
      grantPermissions: buildPermissions({
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: buildPermissions({
        permissionFlagUniversalIdentifiers: [AI_FLAG],
      }),
      expectedApprovedPermissions: buildPermissions({
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    },
  },
  {
    title: 'a narrower request narrows switches, objects and flags',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: true }),
        ],
      }),
      grantPermissions: buildPermissions({
        role: {
          canReadAllObjectRecords: true,
          canUpdateAllObjectRecords: true,
          canAccessAllTools: true,
        },
        objectPermissions: [
          objectPermission(PERSON, { canDestroyObjectRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: true }),
        ],
      }),
    },
  },
  {
    title:
      'narrowing a switch keeps what the request still asks for on an object',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, {
            canReadObjectRecords: true,
            canUpdateObjectRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
      }),
      expectedPendingPermissions: buildPermissions({
        objectPermissions: [
          pendingObjectPermission(COMPANY, ['canUpdateObjectRecords']),
        ],
      }),
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: true }),
        ],
      }),
    },
  },
];

describe('computeApplicationGrantRolePendingPermissions', () => {
  it.each(testCases)(
    '$title',
    ({
      context: {
        requestedPermissions,
        grantPermissions,
        expectedPendingPermissions,
      },
    }) => {
      expect(
        computeApplicationGrantRolePendingPermissions({
          requestedPermissions,
          grantPermissions,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
        }),
      ).toEqual(expectedPendingPermissions);
    },
  );
});

describe('computeApprovedApplicationGrantRolePermissions', () => {
  it.each(testCases)(
    '$title',
    ({
      context: {
        requestedPermissions,
        grantPermissions,
        expectedApprovedPermissions,
      },
    }) => {
      expect(
        computeApprovedApplicationGrantRolePermissions({
          requestedPermissions,
          grantPermissions,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
        }),
      ).toEqual(expectedApprovedPermissions);
    },
  );

  it.each(testCases)(
    'still shows the same pending permissions once the sync wrote its grant: $title',
    ({ context: { requestedPermissions, grantPermissions } }) => {
      const approvedPermissions =
        computeApprovedApplicationGrantRolePermissions({
          requestedPermissions,
          grantPermissions,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
        });

      expect(
        computeApplicationGrantRolePendingPermissions({
          requestedPermissions,
          grantPermissions: approvedPermissions,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
        }),
      ).toEqual(
        computeApplicationGrantRolePendingPermissions({
          requestedPermissions,
          grantPermissions,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
        }),
      );
    },
  );

  it('approving the request leaves nothing pending', () => {
    const requestedPermissions = buildPermissions({
      role: { canReadAllObjectRecords: true, canAccessAllTools: true },
      objectPermissions: [
        objectPermission(COMPANY, { canDestroyObjectRecords: true }),
      ],
      permissionFlagUniversalIdentifiers: [AI_FLAG],
    });

    expect(
      computeApplicationGrantRolePendingPermissions({
        requestedPermissions,
        grantPermissions: requestedPermissions,
        ownObjectUniversalIdentifiers: OWN_OBJECTS,
      }),
    ).toEqual(NOTHING_PENDING);
  });
});
