import { type EachTestingContext } from 'twenty-shared/testing';

import {
  type ApplicationGrantRoleObjectPermission,
  type ApplicationGrantRolePendingPermissions,
  type ApplicationGrantRolePermissions,
} from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';
import { computeApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-pending-permissions.util';
import { computeApprovedApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-approved-application-grant-role-permissions.util';

const COMPANY = 'company-universal-identifier';
const PERSON = 'person-universal-identifier';
const OWN_INVOICE = 'own-invoice-universal-identifier';
const WORKFLOWS_FLAG = 'workflows-flag-universal-identifier';
const AI_FLAG = 'ai-flag-universal-identifier';

const OWN_OBJECTS = new Set([OWN_INVOICE]);

const buildObjectPermission = (
  overrides: Partial<ApplicationGrantRoleObjectPermission>,
): ApplicationGrantRoleObjectPermission => ({
  canReadObjectRecords: null,
  canCreateObjectRecords: null,
  canUpdateObjectRecords: null,
  canSoftDeleteObjectRecords: null,
  canDestroyObjectRecords: null,
  ...overrides,
});

const buildPermissions = ({
  switches = {},
  objectPermissions = {},
  permissionFlagUniversalIdentifiers = [],
}: {
  switches?: Partial<ApplicationGrantRolePermissions['switches']>;
  objectPermissions?: Record<
    string,
    Partial<ApplicationGrantRoleObjectPermission>
  >;
  permissionFlagUniversalIdentifiers?: string[];
}): ApplicationGrantRolePermissions => ({
  switches: {
    canReadAllObjectRecords: false,
    canCreateAllObjectRecords: false,
    canUpdateAllObjectRecords: false,
    canSoftDeleteAllObjectRecords: false,
    canDestroyAllObjectRecords: false,
    canUpdateAllSettings: false,
    canAccessAllTools: false,
    canAccessAllAgentChatChannels: false,
    ...switches,
  },
  objectPermissionByObjectUniversalIdentifier: Object.fromEntries(
    Object.entries(objectPermissions).map(
      ([objectUniversalIdentifier, value]) => [
        objectUniversalIdentifier,
        buildObjectPermission(value),
      ],
    ),
  ),
  permissionFlagUniversalIdentifiers,
});

const NOTHING_PENDING: ApplicationGrantRolePendingPermissions = {
  switches: [],
  objectPermissions: [],
  permissionFlagUniversalIdentifiers: [],
};

type GrantTestContext = {
  requestedPermissions: ApplicationGrantRolePermissions;
  grantPermissions: ApplicationGrantRolePermissions;
  expectedPendingPermissions: ApplicationGrantRolePendingPermissions;
  expectedApprovedPermissions: ApplicationGrantRolePermissions;
};

const testCases: EachTestingContext<GrantTestContext>[] = [
  {
    title: 'the same request leaves nothing pending and keeps the grant',
    context: {
      requestedPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
        objectPermissions: { [COMPANY]: { canUpdateObjectRecords: true } },
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      grantPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
        objectPermissions: { [COMPANY]: { canUpdateObjectRecords: true } },
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
        objectPermissions: { [COMPANY]: { canUpdateObjectRecords: true } },
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    },
  },
  {
    title: 'turning on an "all objects" switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: {
        ...NOTHING_PENDING,
        switches: ['canReadAllObjectRecords'],
      },
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: { [OWN_INVOICE]: { canReadObjectRecords: true } },
      }),
    },
  },
  {
    title: 'each settings switch turned on is pending',
    context: {
      requestedPermissions: buildPermissions({
        switches: {
          canUpdateAllSettings: true,
          canAccessAllTools: true,
          canAccessAllAgentChatChannels: true,
        },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: {
        ...NOTHING_PENDING,
        switches: [
          'canUpdateAllSettings',
          'canAccessAllTools',
          'canAccessAllAgentChatChannels',
        ],
      },
      expectedApprovedPermissions: buildPermissions({}),
    },
  },
  {
    title:
      'each wider action on an object the application does not declare is pending',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: {
          [COMPANY]: {
            canReadObjectRecords: true,
            canCreateObjectRecords: true,
            canUpdateObjectRecords: true,
            canSoftDeleteObjectRecords: true,
            canDestroyObjectRecords: true,
          },
        },
      }),
      grantPermissions: buildPermissions({
        objectPermissions: { [COMPANY]: { canReadObjectRecords: true } },
      }),
      expectedPendingPermissions: {
        ...NOTHING_PENDING,
        objectPermissions: [
          {
            objectUniversalIdentifier: COMPANY,
            actions: [
              'canCreateObjectRecords',
              'canUpdateObjectRecords',
              'canSoftDeleteObjectRecords',
              'canDestroyObjectRecords',
            ],
          },
        ],
      },
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: { [COMPANY]: { canReadObjectRecords: true } },
      }),
    },
  },
  {
    title:
      'an object value inheriting a pending switch is only listed under the switch',
    context: {
      requestedPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
        objectPermissions: { [COMPANY]: { canUpdateObjectRecords: true } },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: {
        ...NOTHING_PENDING,
        switches: ['canReadAllObjectRecords'],
        objectPermissions: [
          {
            objectUniversalIdentifier: COMPANY,
            actions: ['canUpdateObjectRecords'],
          },
        ],
      },
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: {
          [COMPANY]: {},
          [OWN_INVOICE]: { canReadObjectRecords: true },
        },
      }),
    },
  },
  {
    title: 'dropping an explicit refusal under a granted switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
      }),
      grantPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
        objectPermissions: { [COMPANY]: { canReadObjectRecords: false } },
      }),
      expectedPendingPermissions: {
        ...NOTHING_PENDING,
        objectPermissions: [
          {
            objectUniversalIdentifier: COMPANY,
            actions: ['canReadObjectRecords'],
          },
        ],
      },
      expectedApprovedPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
        objectPermissions: { [COMPANY]: { canReadObjectRecords: false } },
      }),
    },
  },
  {
    title:
      'an explicit value the grant covers through its switch is not pending',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: { [COMPANY]: { canReadObjectRecords: true } },
      }),
      grantPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: { [COMPANY]: { canReadObjectRecords: true } },
      }),
    },
  },
  {
    title: 'access to the application own objects follows the request',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: {
          [OWN_INVOICE]: {
            canReadObjectRecords: true,
            canUpdateObjectRecords: true,
          },
        },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: {
          [OWN_INVOICE]: {
            canReadObjectRecords: true,
            canUpdateObjectRecords: true,
          },
        },
      }),
    },
  },
  {
    title: 'own objects keep what a pending switch gives them, and only that',
    context: {
      requestedPermissions: buildPermissions({
        switches: {
          canReadAllObjectRecords: true,
          canUpdateAllObjectRecords: true,
        },
      }),
      grantPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
      }),
      expectedPendingPermissions: {
        ...NOTHING_PENDING,
        switches: ['canUpdateAllObjectRecords'],
      },
      expectedApprovedPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
        objectPermissions: { [OWN_INVOICE]: { canUpdateObjectRecords: true } },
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
      expectedPendingPermissions: {
        ...NOTHING_PENDING,
        permissionFlagUniversalIdentifiers: [AI_FLAG],
      },
      expectedApprovedPermissions: buildPermissions({
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    },
  },
  {
    title: 'a narrower request narrows switches, objects and flags',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: { [COMPANY]: { canReadObjectRecords: true } },
      }),
      grantPermissions: buildPermissions({
        switches: {
          canReadAllObjectRecords: true,
          canUpdateAllObjectRecords: true,
          canAccessAllTools: true,
        },
        objectPermissions: { [PERSON]: { canDestroyObjectRecords: true } },
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: { [COMPANY]: { canReadObjectRecords: true } },
      }),
    },
  },
  {
    title:
      'narrowing a switch keeps what the request still asks for on an object',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: {
          [COMPANY]: {
            canReadObjectRecords: true,
            canUpdateObjectRecords: true,
          },
        },
      }),
      grantPermissions: buildPermissions({
        switches: { canReadAllObjectRecords: true },
      }),
      expectedPendingPermissions: {
        ...NOTHING_PENDING,
        objectPermissions: [
          {
            objectUniversalIdentifier: COMPANY,
            actions: ['canUpdateObjectRecords'],
          },
        ],
      },
      expectedApprovedPermissions: buildPermissions({
        objectPermissions: { [COMPANY]: { canReadObjectRecords: true } },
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

      const pendingAfterSync = computeApplicationGrantRolePendingPermissions({
        requestedPermissions,
        grantPermissions: approvedPermissions,
        ownObjectUniversalIdentifiers: OWN_OBJECTS,
      });

      expect(pendingAfterSync).toEqual(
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
      switches: { canReadAllObjectRecords: true, canAccessAllTools: true },
      objectPermissions: { [COMPANY]: { canDestroyObjectRecords: true } },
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
