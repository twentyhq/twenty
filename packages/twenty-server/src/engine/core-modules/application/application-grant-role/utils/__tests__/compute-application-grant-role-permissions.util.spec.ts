import { type EachTestingContext } from 'twenty-shared/testing';

import { ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';
import { ApplicationSettingsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-settings-permission.enum';
import { type ApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-pending-permissions.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { computeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-permissions.util';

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

const buildPendingPermissions = ({
  allRecords = [],
  objects = [],
  settings = [],
  permissionFlagUniversalIdentifiers = [],
}: Partial<
  ApplicationGrantRolePendingPermissions['recordsPermissions'] &
    Omit<ApplicationGrantRolePendingPermissions, 'recordsPermissions'>
>): ApplicationGrantRolePendingPermissions => ({
  recordsPermissions: { allRecords, objects },
  settings,
  permissionFlagUniversalIdentifiers,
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

type GrantTestContext = {
  requestedPermissions: GrantRolePermissions;
  grantPermissions: GrantRolePermissions;
  expectedPendingPermissions: ApplicationGrantRolePendingPermissions | null;
  expectedRequestedPermissionsWithoutPending: GrantRolePermissions;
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
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: [ApplicationRecordsPermission.CAN_READ_ALL_RECORDS],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: buildPendingPermissions({
        settings: [
          ApplicationSettingsPermission.CAN_UPDATE_ALL_SETTINGS,
          ApplicationSettingsPermission.CAN_ACCESS_ALL_TOOLS,
          ApplicationSettingsPermission.CAN_ACCESS_ALL_AGENT_CHAT_CHANNELS,
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({}),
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
      expectedPendingPermissions: buildPendingPermissions({
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            recordsPermissions: [
              ApplicationRecordsPermission.CAN_CREATE_ALL_RECORDS,
              ApplicationRecordsPermission.CAN_UPDATE_ALL_RECORDS,
              ApplicationRecordsPermission.CAN_SOFT_DELETE_ALL_RECORDS,
              ApplicationRecordsPermission.CAN_DESTROY_ALL_RECORDS,
            ],
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: [ApplicationRecordsPermission.CAN_READ_ALL_RECORDS],
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            recordsPermissions: [
              ApplicationRecordsPermission.CAN_UPDATE_ALL_RECORDS,
            ],
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: buildPendingPermissions({
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            recordsPermissions: [
              ApplicationRecordsPermission.CAN_READ_ALL_RECORDS,
            ],
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: [ApplicationRecordsPermission.CAN_UPDATE_ALL_RECORDS],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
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
      expectedPendingPermissions: buildPendingPermissions({
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            recordsPermissions: [
              ApplicationRecordsPermission.CAN_UPDATE_ALL_RECORDS,
            ],
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadObjectRecords: true }),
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
      role: { canReadAllObjectRecords: true, canAccessAllTools: true },
      objectPermissions: [
        objectPermission(COMPANY, { canDestroyObjectRecords: true }),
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
