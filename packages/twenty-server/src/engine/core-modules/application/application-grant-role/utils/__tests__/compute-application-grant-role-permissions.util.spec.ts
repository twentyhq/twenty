import {
  type ApprovedPermissions,
  type ApprovedRecordsPermissions,
  type ApplicationPermissionGrant,
  type ObjectRecordsPermissionsGrant,
  type RecordsPermissions,
  type RolePermissionGrants,
} from 'twenty-shared/application';
import { type EachTestingContext } from 'twenty-shared/testing';

import { computeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-permissions.util';

const COMPANY = 'company-universal-identifier';
const PERSON = 'person-universal-identifier';
const OWN_INVOICE = 'own-invoice-universal-identifier';
const WORKFLOWS_FLAG = 'workflows-flag-universal-identifier';
const AI_FLAG = 'ai-flag-universal-identifier';
const LINEAR_APP = 'linear-application-universal-identifier';

const OWN_OBJECTS = new Set([OWN_INVOICE]);
const OWN_APP = 'own-application-universal-identifier';

const objectPermission = (
  objectUniversalIdentifier: string,
  values: Partial<RecordsPermissions> = {},
): ObjectRecordsPermissionsGrant => ({ objectUniversalIdentifier, ...values });

const applicationPermission = (
  applicationUniversalIdentifier: string,
  values: Partial<
    Omit<ApplicationPermissionGrant, 'applicationUniversalIdentifier'>
  > = {},
): ApplicationPermissionGrant => ({
  applicationUniversalIdentifier,
  canAccessApplication: false,
  canAccessAllPermissionFlags: false,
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
  canAccessAllApplications = false,
  applicationPermissions = [],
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
  canAccessAllInboxChannels: canAccessAllAgentChatChannels,
  canAccessAllAgentChatChannels,
  canAccessAllApplications,
  applicationPermissions,
  permissionFlagUniversalIdentifiers,
});

type RoleSwitches = RecordsPermissions &
  Required<
    Pick<
      RolePermissionGrants,
      | 'canUpdateAllSettings'
      | 'canAccessAllTools'
      | 'canAccessAllInboxChannels'
      | 'canAccessAllApplications'
    >
  >;

const buildPermissions = ({
  role = {},
  objectPermissions = [],
  applicationPermissions = [],
  permissionFlagUniversalIdentifiers = [],
}: {
  role?: Partial<RoleSwitches>;
  objectPermissions?: ObjectRecordsPermissionsGrant[];
  applicationPermissions?: ApplicationPermissionGrant[];
  permissionFlagUniversalIdentifiers?: string[];
}): RolePermissionGrants => {
  const {
    canReadAllRecords = false,
    canCreateAllRecords = false,
    canUpdateAllRecords = false,
    canSoftDeleteAllRecords = false,
    canDestroyAllRecords = false,
    canUpdateAllSettings = false,
    canAccessAllTools = false,
    canAccessAllInboxChannels = false,
    canAccessAllApplications = false,
  } = role;

  return {
    recordsPermissions: {
      canReadAllRecords,
      canCreateAllRecords,
      canUpdateAllRecords,
      canSoftDeleteAllRecords,
      canDestroyAllRecords,
      objects: objectPermissions,
    },
    canUpdateAllSettings,
    canAccessAllTools,
    canAccessAllInboxChannels,
    canAccessAllApplications,
    applicationPermissions,
    permissionFlagUniversalIdentifiers,
  };
};

type GrantTestContext = {
  requestedPermissions: RolePermissionGrants;
  grantPermissions: RolePermissionGrants;
  expectedPendingPermissions: ApprovedPermissions | null;
  expectedRequestedPermissionsWithoutPending: RolePermissionGrants;
};

const testCases: EachTestingContext<GrantTestContext>[] = [
  {
    title: 'the same request leaves nothing pending and keeps the grant',
    context: {
      requestedPermissions: buildPermissions({
        role: { canReadAllRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, {
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, {
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        role: { canReadAllRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, {
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    },
  },
  {
    title: 'turning on an "all objects" switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        role: { canReadAllRecords: true },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: { canReadAllRecords: true },
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objectPermissions: [
          objectPermission(OWN_INVOICE, { canReadAllRecords: true }),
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
          canAccessAllInboxChannels: true,
          canAccessAllApplications: true,
        },
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPendingPermissions({
        canUpdateAllSettings: true,
        canAccessAllTools: true,
        canAccessAllAgentChatChannels: true,
        canAccessAllApplications: true,
      }),
      // its own application needs no approval, so it keeps access while all applications are pending
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        applicationPermissions: [
          applicationPermission(OWN_APP, {
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          }),
        ],
      }),
    },
  },
  {
    title:
      'each wider action on an object the application does not declare is pending',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, {
            canReadAllRecords: true,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
            canSoftDeleteAllRecords: true,
            canDestroyAllRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadAllRecords: true }),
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
        objectPermissions: [
          objectPermission(COMPANY, { canReadAllRecords: true }),
        ],
      }),
    },
  },
  {
    title:
      'an object value inheriting a pending switch is only listed under the switch',
    context: {
      requestedPermissions: buildPermissions({
        role: { canReadAllRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, {
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: { canReadAllRecords: true },
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY),
          objectPermission(OWN_INVOICE, { canReadAllRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'dropping an explicit refusal under a granted switch is pending',
    context: {
      requestedPermissions: buildPermissions({
        role: { canReadAllRecords: true },
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, { canReadAllRecords: false }),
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
        role: { canReadAllRecords: true },
        objectPermissions: [
          objectPermission(COMPANY, { canReadAllRecords: false }),
        ],
      }),
    },
  },
  {
    title: 'an object value the grant covers through its switch is not pending',
    context: {
      requestedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadAllRecords: true }),
        ],
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllRecords: true },
      }),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadAllRecords: true }),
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
            canReadAllRecords: true,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objectPermissions: [
          objectPermission(OWN_INVOICE, {
            canReadAllRecords: true,
            canCreateAllRecords: true,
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
        role: {
          canReadAllRecords: true,
          canCreateAllRecords: true,
          canUpdateAllRecords: true,
        },
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllRecords: true },
      }),
      expectedPendingPermissions: buildPendingPermissions({
        allRecords: { canCreateAllRecords: true, canUpdateAllRecords: true },
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        role: { canReadAllRecords: true },
        objectPermissions: [
          objectPermission(OWN_INVOICE, {
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          }),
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
          objectPermission(COMPANY, { canReadAllRecords: true }),
        ],
      }),
      grantPermissions: buildPermissions({
        role: {
          canReadAllRecords: true,
          canUpdateAllRecords: true,
          canAccessAllTools: true,
        },
        objectPermissions: [
          objectPermission(PERSON, { canDestroyAllRecords: true }),
        ],
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadAllRecords: true }),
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
            canReadAllRecords: true,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({
        role: { canReadAllRecords: true },
      }),
      expectedPendingPermissions: buildPendingPermissions({
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          },
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        objectPermissions: [
          objectPermission(COMPANY, { canReadAllRecords: true }),
        ],
      }),
    },
  },
  {
    title: 'access to a new application is pending',
    context: {
      requestedPermissions: buildPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, {
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: buildPendingPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, {
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          }),
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        applicationPermissions: [applicationPermission(LINEAR_APP)],
      }),
    },
  },
  {
    title: 'an application keeps its granted access while more is pending',
    context: {
      requestedPermissions: buildPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, {
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, { canAccessApplication: true }),
        ],
      }),
      expectedPendingPermissions: buildPendingPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, {
            canAccessAllPermissionFlags: true,
          }),
        ],
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, { canAccessApplication: true }),
        ],
      }),
    },
  },
  {
    title: 'access to its own application is never pending',
    context: {
      requestedPermissions: buildPermissions({
        applicationPermissions: [
          applicationPermission(OWN_APP, {
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          }),
        ],
      }),
      grantPermissions: buildPermissions({}),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        applicationPermissions: [
          applicationPermission(OWN_APP, {
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          }),
        ],
      }),
    },
  },
  {
    title: 'access to all applications already covers an application',
    context: {
      requestedPermissions: buildPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, { canAccessApplication: true }),
        ],
      }),
      grantPermissions: buildPermissions({
        role: { canAccessAllApplications: true },
      }),
      expectedPendingPermissions: null,
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, { canAccessApplication: true }),
        ],
      }),
    },
  },
  {
    title:
      'pending access to all applications keeps an application the grant already gives',
    context: {
      requestedPermissions: buildPermissions({
        role: { canAccessAllApplications: true },
      }),
      grantPermissions: buildPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, { canAccessApplication: true }),
        ],
      }),
      expectedPendingPermissions: buildPendingPermissions({
        canAccessAllApplications: true,
      }),
      expectedRequestedPermissionsWithoutPending: buildPermissions({
        applicationPermissions: [
          applicationPermission(LINEAR_APP, { canAccessApplication: true }),
          applicationPermission(OWN_APP, {
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          }),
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
          ownApplicationUniversalIdentifier: OWN_APP,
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
          ownApplicationUniversalIdentifier: OWN_APP,
        });

      expect(
        computeApplicationGrantRolePermissions({
          requestedPermissions,
          grantPermissions: requestedPermissionsWithoutPending,
          ownObjectUniversalIdentifiers: OWN_OBJECTS,
          ownApplicationUniversalIdentifier: OWN_APP,
        }).pendingPermissions,
      ).toEqual(pendingPermissions);
    },
  );

  it('approving the request leaves nothing pending', () => {
    const requestedPermissions = buildPermissions({
      role: { canReadAllRecords: true, canAccessAllTools: true },
      objectPermissions: [
        objectPermission(COMPANY, { canDestroyAllRecords: true }),
      ],
      applicationPermissions: [
        applicationPermission(LINEAR_APP, { canAccessApplication: true }),
      ],
      permissionFlagUniversalIdentifiers: [AI_FLAG],
    });

    expect(
      computeApplicationGrantRolePermissions({
        requestedPermissions,
        grantPermissions: requestedPermissions,
        ownObjectUniversalIdentifiers: OWN_OBJECTS,
        ownApplicationUniversalIdentifier: OWN_APP,
      }),
    ).toEqual({
      pendingPermissions: null,
      requestedPermissionsWithoutPending: requestedPermissions,
    });
  });
});
