import {
  type ApprovedPermissions,
  type ApprovedRecordsPermissions,
} from 'twenty-shared/application';
import { type EachTestingContext } from 'twenty-shared/testing';

import {
  type GrantRoleObjectRecordsPermissions,
  type GrantRolePermissions,
} from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { computeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-permissions.util';

const COMPANY = 'company-universal-identifier';
const PERSON = 'person-universal-identifier';
const OWN_INVOICE = 'own-invoice-universal-identifier';
const WORKFLOWS_FLAG = 'workflows-flag-universal-identifier';
const AI_FLAG = 'ai-flag-universal-identifier';

const OWN_OBJECTS = new Set([OWN_INVOICE]);

const objectRecordsPermissions = (
  objectUniversalIdentifier: string,
  values: Partial<Record<RecordsPermission, boolean | null>> = {},
): GrantRoleObjectRecordsPermissions => ({
  objectUniversalIdentifier,
  canReadAllRecords: null,
  canCreateAllRecords: null,
  canUpdateAllRecords: null,
  canSoftDeleteAllRecords: null,
  canDestroyAllRecords: null,
  ...values,
});

const NO_PENDING_RECORDS_PERMISSIONS: ApprovedRecordsPermissions = {
  canReadAllRecords: false,
  canCreateAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
};

const buildPendingPermissions = ({
  allRecords = {},
  objects = [],
  canUpdateAllSettings = false,
  canAccessAllTools = false,
  canAccessAllAgentChatChannels = false,
  permissionFlagUniversalIdentifiers = [],
}: Partial<Omit<ApprovedPermissions, 'recordsPermissions'>> & {
  allRecords?: Partial<ApprovedRecordsPermissions>;
  objects?: (Partial<ApprovedRecordsPermissions> & {
    objectUniversalIdentifier: string;
  })[];
}): ApprovedPermissions => ({
  recordsPermissions: {
    ...NO_PENDING_RECORDS_PERMISSIONS,
    ...allRecords,
    objects: objects.map((objectRecordsPermissions) => ({
      ...NO_PENDING_RECORDS_PERMISSIONS,
      ...objectRecordsPermissions,
    })),
  },
  canUpdateAllSettings,
  canAccessAllTools,
  canAccessAllAgentChatChannels,
  permissionFlagUniversalIdentifiers,
});

const buildPermissions = ({
  objects = [],
  permissionFlagUniversalIdentifiers = [],
  ...switches
}: Partial<
  Omit<GrantRolePermissions, 'recordsPermissions'> &
    Omit<GrantRolePermissions['recordsPermissions'], 'objects'>
> & {
  objects?: GrantRoleObjectRecordsPermissions[];
}): GrantRolePermissions => {
  const allSwitches = {
    canReadAllRecords: false,
    canCreateAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    canUpdateAllSettings: false,
    canAccessAllTools: false,
    canAccessAllAgentChatChannels: false,
    ...switches,
  };

  return {
    recordsPermissions: {
      canReadAllRecords: allSwitches.canReadAllRecords,
      canCreateAllRecords: allSwitches.canCreateAllRecords,
      canUpdateAllRecords: allSwitches.canUpdateAllRecords,
      canSoftDeleteAllRecords: allSwitches.canSoftDeleteAllRecords,
      canDestroyAllRecords: allSwitches.canDestroyAllRecords,
      objects,
    },
    canUpdateAllSettings: allSwitches.canUpdateAllSettings,
    canAccessAllTools: allSwitches.canAccessAllTools,
    canAccessAllAgentChatChannels: allSwitches.canAccessAllAgentChatChannels,
    permissionFlagUniversalIdentifiers,
  };
};

type GrantTestContext = {
  requestedPermissions: GrantRolePermissions;
  grantPermissions: GrantRolePermissions;
  expectedPendingPermissions: ApprovedPermissions | null;
  expectedRequestedPermissionsWithoutPending: GrantRolePermissions;
};

const testCases: EachTestingContext<GrantTestContext>[] = [
  {
    title: 'the same request leaves nothing pending and keeps the grant',
    context: {
      requestedPermissions: buildPermissions({
        canReadAllRecords: true,
        objects: [
          objectRecordsPermissions(COMPANY, { canUpdateAllRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      grantPermissions: buildPermissions({
        canReadAllRecords: true,
        objects: [
          objectRecordsPermissions(COMPANY, { canUpdateAllRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        canReadAllRecords: true,
        objects: [
          objectRecordsPermissions(COMPANY, { canUpdateAllRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    },
  },
  {
    title: 'turning on an "all objects" switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        canReadAllRecords: true,
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: { canReadAllRecords: true },
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objects: [
          objectRecordsPermissions(OWN_INVOICE, { canReadAllRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'each settings switch turned on is pending',
    context: {
      requestedPermissions: buildPermissions({
        canUpdateAllSettings: true,
        canAccessAllTools: true,
        canAccessAllAgentChatChannels: true,
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPendingPermissions({
        canUpdateAllSettings: true,
        canAccessAllTools: true,
        canAccessAllAgentChatChannels: true,
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({}),
    },
  },
  {
    title:
      'each wider action on an object the application does not declare is pending',
    context: {
      requestedPermissions: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY, {
            canReadAllRecords: true,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
            canSoftDeleteAllRecords: true,
            canDestroyAllRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: true }),
        ],
      }),
      expectedPendingPermissions: buildPendingPermissions({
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
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: true }),
        ],
      }),
    },
  },
  {
    title:
      'an object value inheriting a pending switch is only listed under the switch',
    context: {
      requestedPermissions: buildPermissions({
        canReadAllRecords: true,
        objects: [
          objectRecordsPermissions(COMPANY, { canUpdateAllRecords: true }),
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: { canReadAllRecords: true },
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            canUpdateAllRecords: true,
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY),
          objectRecordsPermissions(OWN_INVOICE, { canReadAllRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'dropping an explicit refusal under a granted switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        canReadAllRecords: true,
      }),
      grantPermissions: buildPermissions({
        canReadAllRecords: true,
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: false }),
        ],
      }),
      expectedPendingPermissions: buildPendingPermissions({
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            canReadAllRecords: true,
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        canReadAllRecords: true,
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: false }),
        ],
      }),
    },
  },
  {
    title: 'an object value the grant covers through its switch is not pending',
    context: {
      requestedPermissions: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: true }),
        ],
      }),
      grantPermissions: buildPermissions({
        canReadAllRecords: true,
      }),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'access to the application own objects follows the request',
    context: {
      requestedPermissions: buildPermissions({
        objects: [
          objectRecordsPermissions(OWN_INVOICE, {
            canReadAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objects: [
          objectRecordsPermissions(OWN_INVOICE, {
            canReadAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
      }),
    },
  },
  {
    title: 'own objects keep what a pending switch gives them, and only that',
    context: {
      requestedPermissions: buildPermissions({
        canReadAllRecords: true,
        canUpdateAllRecords: true,
      }),
      grantPermissions: buildPermissions({
        canReadAllRecords: true,
      }),
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: { canUpdateAllRecords: true },
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        canReadAllRecords: true,
        objects: [
          objectRecordsPermissions(OWN_INVOICE, { canUpdateAllRecords: true }),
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
      expectedPendingPermissions: buildPendingPermissions({
        permissionFlagUniversalIdentifiers: [AI_FLAG],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    },
  },
  {
    title: 'a narrower request narrows switches, objects and flags',
    context: {
      requestedPermissions: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: true }),
        ],
      }),
      grantPermissions: buildPermissions({
        canReadAllRecords: true,
        canUpdateAllRecords: true,
        canAccessAllTools: true,
        objects: [
          objectRecordsPermissions(PERSON, { canDestroyAllRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: true }),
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
          objectRecordsPermissions(COMPANY, {
            canReadAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({
        canReadAllRecords: true,
      }),
      expectedPendingPermissions: buildPendingPermissions({
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            canUpdateAllRecords: true,
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objects: [
          objectRecordsPermissions(COMPANY, { canReadAllRecords: true }),
        ],
      }),
    },
  },
];

describe('computeApplicationGrantRolePermissions', () => {
  it.each(testCases)(
    '$title',
    ({
      context: {
        requestedPermissions,
        grantPermissions,
        expectedPendingPermissions,
        expectedRequestedPermissionsWithoutPending,
      },
    }) => {
      expect(
        computeApplicationGrantRolePermissions({
          requestedPermissions,
          grantPermissions,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
        }),
      ).toEqual({
        pendingPermissions: expectedPendingPermissions,
        requestedPermissionsWithoutPending:
          expectedRequestedPermissionsWithoutPending,
      });
    },
  );

  it.each(testCases)(
    'still shows the same pending permissions once the sync wrote its grant: $title',
    ({ context: { requestedPermissions, grantPermissions } }) => {
      const { pendingPermissions, requestedPermissionsWithoutPending } =
        computeApplicationGrantRolePermissions({
          requestedPermissions,
          grantPermissions,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
        });

      expect(
        computeApplicationGrantRolePermissions({
          requestedPermissions,
          grantPermissions: requestedPermissionsWithoutPending,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
        }).pendingPermissions,
      ).toEqual(pendingPermissions);
    },
  );

  it('approving the request leaves nothing pending', () => {
    const requestedPermissions = buildPermissions({
      canReadAllRecords: true,
      canAccessAllTools: true,
      objects: [
        objectRecordsPermissions(COMPANY, { canDestroyAllRecords: true }),
      ],
      permissionFlagUniversalIdentifiers: [AI_FLAG],
    });

    expect(
      computeApplicationGrantRolePermissions({
        requestedPermissions,
        grantPermissions: requestedPermissions,
        ownObjectUniversalIdentifiers: OWN_OBJECTS,
      }),
    ).toEqual({
      pendingPermissions: null,
      requestedPermissionsWithoutPending: requestedPermissions,
    });
  });
});
