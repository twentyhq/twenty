import { type AllRecordsPermissionsManifest } from 'twenty-shared/application';
import { type EachTestingContext } from 'twenty-shared/testing';

import {
  type ApplicationGrantRoleObjectRecordsPermissions,
  type ApplicationGrantRolePermissions,
  type ApplicationGrantRoleSettingsSwitch,
} from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';
import { computeApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-pending-permissions.util';
import { computeApprovedApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-approved-application-grant-role-permissions.util';

const COMPANY = 'company-universal-identifier';
const PERSON = 'person-universal-identifier';
const OWN_INVOICE = 'own-invoice-universal-identifier';
const WORKFLOWS_FLAG = 'workflows-flag-universal-identifier';
const AI_FLAG = 'ai-flag-universal-identifier';

const OWN_OBJECTS = new Set([OWN_INVOICE]);

const buildPermissions = ({
  recordsPermissions = {},
  objects = [],
  settings = {},
  permissionFlagUniversalIdentifiers = [],
}: {
  recordsPermissions?: AllRecordsPermissionsManifest;
  objects?: ApplicationGrantRoleObjectRecordsPermissions[];
  settings?: Partial<Record<ApplicationGrantRoleSettingsSwitch, boolean>>;
  permissionFlagUniversalIdentifiers?: string[];
}): ApplicationGrantRolePermissions => ({
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  canAccessAllAgentChatChannels: false,
  ...settings,
  recordsPermissions: {
    canReadAllRecords: false,
    canCreateAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    ...recordsPermissions,
    objects,
  },
  permissionFlagUniversalIdentifiers,
});

const NOTHING_PENDING = buildPermissions({});

type GrantTestContext = {
  requestedPermissions: ApplicationGrantRolePermissions;
  grantPermissions: ApplicationGrantRolePermissions;
  expectedPendingPermissions: ApplicationGrantRolePermissions;
  expectedApprovedPermissions: ApplicationGrantRolePermissions;
};

const testCases: EachTestingContext<GrantTestContext>[] = [
  {
    title: 'the same request leaves nothing pending and keeps the grant',
    context: {
      requestedPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
        objects: [
          { objectUniversalIdentifier: COMPANY, canUpdateAllRecords: true },
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      grantPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
        objects: [
          { objectUniversalIdentifier: COMPANY, canUpdateAllRecords: true },
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
        objects: [
          { objectUniversalIdentifier: COMPANY, canUpdateAllRecords: true },
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    },
  },
  {
    title: 'turning on an "all records" switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
      }),
      expectedApprovedPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: OWN_INVOICE, canReadAllRecords: true },
        ],
      }),
    },
  },
  {
    title: 'each settings switch turned on is pending',
    context: {
      requestedPermissions: buildPermissions({
        settings: {
          canUpdateAllSettings: true,
          canAccessAllTools: true,
          canAccessAllAgentChatChannels: true,
        },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPermissions({
        settings: {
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
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            canReadAllRecords: true,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
            canSoftDeleteAllRecords: true,
            canDestroyAllRecords: true,
          },
        ],
      }),
      grantPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      }),
      expectedPendingPermissions: buildPermissions({
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
            canSoftDeleteAllRecords: true,
            canDestroyAllRecords: true,
          },
        ],
      }),
      expectedApprovedPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      }),
    },
  },
  {
    title:
      'an object value inheriting a pending switch is only listed under the switch',
    context: {
      requestedPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
        objects: [
          { objectUniversalIdentifier: COMPANY, canUpdateAllRecords: true },
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
        objects: [
          { objectUniversalIdentifier: COMPANY, canUpdateAllRecords: true },
        ],
      }),
      expectedApprovedPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY },
          { objectUniversalIdentifier: OWN_INVOICE, canReadAllRecords: true },
        ],
      }),
    },
  },
  {
    title: 'dropping an explicit refusal under a granted switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
      }),
      grantPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: false },
        ],
      }),
      expectedPendingPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      }),
      expectedApprovedPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: false },
        ],
      }),
    },
  },
  {
    title: 'an object value the grant covers through its switch is not pending',
    context: {
      requestedPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      }),
      grantPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      }),
    },
  },
  {
    title: 'access to the application own objects follows the request',
    context: {
      requestedPermissions: buildPermissions({
        objects: [
          {
            objectUniversalIdentifier: OWN_INVOICE,
            canReadAllRecords: true,
            canUpdateAllRecords: true,
          },
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objects: [
          {
            objectUniversalIdentifier: OWN_INVOICE,
            canReadAllRecords: true,
            canUpdateAllRecords: true,
          },
        ],
      }),
    },
  },
  {
    title: 'own objects keep what a pending switch gives them, and only that',
    context: {
      requestedPermissions: buildPermissions({
        recordsPermissions: {
          canReadAllRecords: true,
          canUpdateAllRecords: true,
        },
      }),
      grantPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
      }),
      expectedPendingPermissions: buildPermissions({
        recordsPermissions: { canUpdateAllRecords: true },
      }),
      expectedApprovedPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
        objects: [
          { objectUniversalIdentifier: OWN_INVOICE, canUpdateAllRecords: true },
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
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      }),
      grantPermissions: buildPermissions({
        recordsPermissions: {
          canReadAllRecords: true,
          canUpdateAllRecords: true,
        },
        settings: { canAccessAllTools: true },
        objects: [
          { objectUniversalIdentifier: PERSON, canDestroyAllRecords: true },
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: NOTHING_PENDING,
      expectedApprovedPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      }),
    },
  },
  {
    title:
      'narrowing a switch keeps what the request still asks for on an object',
    context: {
      requestedPermissions: buildPermissions({
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            canReadAllRecords: true,
            canUpdateAllRecords: true,
          },
        ],
      }),
      grantPermissions: buildPermissions({
        recordsPermissions: { canReadAllRecords: true },
      }),
      expectedPendingPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY, canUpdateAllRecords: true },
        ],
      }),
      expectedApprovedPermissions: buildPermissions({
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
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
      recordsPermissions: { canReadAllRecords: true },
      settings: { canAccessAllTools: true },
      objects: [
        { objectUniversalIdentifier: COMPANY, canDestroyAllRecords: true },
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
