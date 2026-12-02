import {
  buildCurrentRoleConditionalEvaluationNode,
  buildDeviceConditionalEvaluationNode,
  CONDITIONAL_EVALUATION_DEVICES,
  type ConditionalEvaluationDevice,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { computePageLayoutWidgetVisibilityUpdateOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-page-layout-widget-visibility-update-or-throw.util';
import { getPageLayoutWidgetVisibility } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-visibility.util';

const SALES_ROLE_UNIVERSAL_IDENTIFIER = '11111111-1111-4111-8111-111111111111';
const SUPPORT_ROLE_UNIVERSAL_IDENTIFIER =
  '22222222-2222-4222-8222-222222222222';
const UNKNOWN_ROLE_UNIVERSAL_IDENTIFIER =
  '33333333-3333-4333-8333-333333333333';
const STAGE_FIELD_UNIVERSAL_IDENTIFIER = '44444444-4444-4444-8444-444444444444';
const AGENT_ONLY_ROLE_UNIVERSAL_IDENTIFIER =
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const buildFlatRole = ({
  id,
  universalIdentifier,
  label,
  canBeAssignedToUsers = true,
}: Pick<FlatRole, 'id' | 'universalIdentifier' | 'label'> &
  Partial<Pick<FlatRole, 'canBeAssignedToUsers'>>): FlatRole => ({
  id,
  universalIdentifier,
  label,
  description: null,
  icon: null,
  isEditable: true,
  isSystemSideEffect: false,
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  canAccessAllAgentChatChannels: false,
  canReadAllObjectRecords: true,
  canCreateAllObjectRecords: false,
  canUpdateAllObjectRecords: false,
  canSoftDeleteAllObjectRecords: false,
  canDestroyAllObjectRecords: false,
  canBeAssignedToUsers,
  canBeAssignedToAgents: !canBeAssignedToUsers,
  canBeAssignedToApiKeys: false,
  canBeAssignedToApplications: false,
  workspaceId: '55555555-5555-4555-8555-555555555555',
  applicationId: '66666666-6666-4666-8666-666666666666',
  applicationUniversalIdentifier: '66666666-6666-4666-8666-666666666666',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  roleTargetIds: [],
  roleTargetUniversalIdentifiers: [],
  objectPermissionIds: [],
  objectPermissionUniversalIdentifiers: [],
  rolePermissionFlagIds: [],
  rolePermissionFlagUniversalIdentifiers: [],
  fieldPermissionIds: [],
  fieldPermissionUniversalIdentifiers: [],
  rowLevelPermissionRuleIds: [],
  rowLevelPermissionRuleUniversalIdentifiers: [],
  rowLevelPermissionPredicateIds: [],
  rowLevelPermissionPredicateUniversalIdentifiers: [],
  rowLevelPermissionPredicateGroupIds: [],
  rowLevelPermissionPredicateGroupUniversalIdentifiers: [],
  agentChatChannelRoleIds: [],
  agentChatChannelRoleUniversalIdentifiers: [],
});

const FLAT_ROLE_MAPS = [
  buildFlatRole({
    id: '77777777-7777-4777-8777-777777777777',
    universalIdentifier: SALES_ROLE_UNIVERSAL_IDENTIFIER,
    label: 'Sales',
  }),
  buildFlatRole({
    id: '88888888-8888-4888-8888-888888888888',
    universalIdentifier: SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
    label: 'Support',
  }),
  buildFlatRole({
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    universalIdentifier: AGENT_ONLY_ROLE_UNIVERSAL_IDENTIFIER,
    label: 'Agent only',
    canBeAssignedToUsers: false,
  }),
].reduce<FlatRoleMaps>(
  (flatRoleMaps, flatRole) =>
    addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatRole,
      flatEntityMaps: flatRoleMaps,
    }),
  createEmptyFlatEntityMaps(),
);

const SALES_ROLE_NODE = buildCurrentRoleConditionalEvaluationNode(
  SALES_ROLE_UNIVERSAL_IDENTIFIER,
);
const SUPPORT_ROLE_NODE = buildCurrentRoleConditionalEvaluationNode(
  SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
);
const UNKNOWN_ROLE_NODE = buildCurrentRoleConditionalEvaluationNode(
  UNKNOWN_ROLE_UNIVERSAL_IDENTIFIER,
);
const AGENT_ONLY_ROLE_NODE = buildCurrentRoleConditionalEvaluationNode(
  AGENT_ONLY_ROLE_UNIVERSAL_IDENTIFIER,
);
const DESKTOP_NODE = buildDeviceConditionalEvaluationNode('DESKTOP');
const MOBILE_NODE = buildDeviceConditionalEvaluationNode('MOBILE');

const SALES_OR_SUPPORT_NODE: ConditionalEvaluationNode = {
  type: 'GROUP',
  logicalOperator: 'OR',
  children: [SALES_ROLE_NODE, SUPPORT_ROLE_NODE],
};

const CURRENT_WORKSPACE_MEMBER_NODE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: { type: 'VARIABLE', path: 'currentWorkspaceMember.id' },
  right: { type: 'LITERAL', value: '99999999-9999-4999-8999-999999999999' },
};

const STAGE_IS_WON_NODE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: {
    type: 'FIELD',
    record: 'currentRecord',
    fieldUniversalIdentifier: STAGE_FIELD_UNIVERSAL_IDENTIFIER,
  },
  right: { type: 'LITERAL', value: 'WON' },
};

type CustomVisibilityCase = {
  title: string;
  conditionalAvailability: ConditionalEvaluationNode;
};

const getVisibility = (conditionalAvailability: ConditionalEvaluationNode) =>
  getPageLayoutWidgetVisibility({
    flatWidget: {
      conditionalAvailability,
      conditionalAvailabilityExpression: null,
      conditionalDisplay: null,
    },
    flatRoleMaps: FLAT_ROLE_MAPS,
    isWidgetConditionalAvailabilityEnabled: false,
  });

describe('getPageLayoutWidgetVisibility', () => {
  it('returns EVERYONE when the widget has no conditional availability', () => {
    expect(
      getPageLayoutWidgetVisibility({
        flatWidget: {
          conditionalAvailability: null,
          conditionalAvailabilityExpression: null,
          conditionalDisplay: null,
        },
        flatRoleMaps: FLAT_ROLE_MAPS,
        isWidgetConditionalAvailabilityEnabled: false,
      }),
    ).toEqual({ mode: 'EVERYONE' });
  });

  it.each(CONDITIONAL_EVALUATION_DEVICES)(
    'returns CONDITIONS with the %s device and no roles for a device node',
    (device) => {
      const visibility = getVisibility(
        buildDeviceConditionalEvaluationNode(device),
      );

      expect(visibility).toEqual({ mode: 'CONDITIONS', device, roles: [] });
    },
  );

  it('returns the role label for a single role node', () => {
    expect(getVisibility(SALES_ROLE_NODE)).toEqual({
      mode: 'CONDITIONS',
      device: null,
      roles: ['Sales'],
    });
  });

  it('returns the role labels for an OR group of role nodes', () => {
    expect(getVisibility(SALES_OR_SUPPORT_NODE)).toEqual({
      mode: 'CONDITIONS',
      device: null,
      roles: ['Sales', 'Support'],
    });
  });

  it.each([
    {
      title: 'the role group first',
      children: [SALES_OR_SUPPORT_NODE, DESKTOP_NODE],
    },
    {
      title: 'the device first',
      children: [DESKTOP_NODE, SALES_OR_SUPPORT_NODE],
    },
  ])(
    'returns the device and role labels for an AND group with $title',
    ({ children }) => {
      expect(
        getVisibility({ type: 'GROUP', logicalOperator: 'AND', children }),
      ).toEqual({
        mode: 'CONDITIONS',
        device: 'DESKTOP',
        roles: ['Sales', 'Support'],
      });
    },
  );

  it('returns the device and role label for an AND group of a single role and a device', () => {
    expect(
      getVisibility({
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [SALES_ROLE_NODE, MOBILE_NODE],
      }),
    ).toEqual({ mode: 'CONDITIONS', device: 'MOBILE', roles: ['Sales'] });
  });

  it.each<CustomVisibilityCase>([
    {
      title: 'an unknown role',
      conditionalAvailability: UNKNOWN_ROLE_NODE,
    },
    {
      title: 'an OR group with an unknown role',
      conditionalAvailability: {
        type: 'GROUP',
        logicalOperator: 'OR',
        children: [SALES_ROLE_NODE, UNKNOWN_ROLE_NODE],
      },
    },
    {
      title: 'a device and an unknown role',
      conditionalAvailability: {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [DESKTOP_NODE, UNKNOWN_ROLE_NODE],
      },
    },
    {
      title: 'a role that cannot be assigned to users',
      conditionalAvailability: AGENT_ONLY_ROLE_NODE,
    },
    {
      title: 'an OR group with a role that cannot be assigned to users',
      conditionalAvailability: {
        type: 'GROUP',
        logicalOperator: 'OR',
        children: [SALES_ROLE_NODE, AGENT_ONLY_ROLE_NODE],
      },
    },
    {
      title: 'a device and a role that cannot be assigned to users',
      conditionalAvailability: {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [DESKTOP_NODE, AGENT_ONLY_ROLE_NODE],
      },
    },
    {
      title: 'a workspace member comparison',
      conditionalAvailability: CURRENT_WORKSPACE_MEMBER_NODE,
    },
    {
      title: 'a record field comparison',
      conditionalAvailability: STAGE_IS_WON_NODE,
    },
    {
      title: 'a device and a record field comparison',
      conditionalAvailability: {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [MOBILE_NODE, STAGE_IS_WON_NODE],
      },
    },
    {
      title: 'an OR group of a role and a workspace member comparison',
      conditionalAvailability: {
        type: 'GROUP',
        logicalOperator: 'OR',
        children: [SALES_ROLE_NODE, CURRENT_WORKSPACE_MEMBER_NODE],
      },
    },
  ])('returns CUSTOM for $title', ({ conditionalAvailability }) => {
    expect(getVisibility(conditionalAvailability)).toEqual({
      mode: 'CUSTOM',
      conditionalAvailability,
    });
  });

  it('returns LEGACY when a conditional availability expression is set alongside a tree and conditional availability is disabled', () => {
    expect(
      getPageLayoutWidgetVisibility({
        flatWidget: {
          conditionalAvailability: MOBILE_NODE,
          conditionalAvailabilityExpression: 'device == "MOBILE"',
          conditionalDisplay: null,
        },
        flatRoleMaps: FLAT_ROLE_MAPS,
        isWidgetConditionalAvailabilityEnabled: false,
      }),
    ).toEqual({
      mode: 'LEGACY',
      conditionalAvailabilityExpression: 'device == "MOBILE"',
      conditionalDisplay: null,
    });
  });

  it('returns LEGACY when a conditional display is set alongside a tree and conditional availability is disabled', () => {
    expect(
      getPageLayoutWidgetVisibility({
        flatWidget: {
          conditionalAvailability: SALES_ROLE_NODE,
          conditionalAvailabilityExpression: null,
          conditionalDisplay: { device: 'DESKTOP' },
        },
        flatRoleMaps: FLAT_ROLE_MAPS,
        isWidgetConditionalAvailabilityEnabled: false,
      }),
    ).toEqual({
      mode: 'LEGACY',
      conditionalAvailabilityExpression: null,
      conditionalDisplay: { device: 'DESKTOP' },
    });
  });

  it('reads the tree when conditional availability is enabled even if legacy rules are still set', () => {
    expect(
      getPageLayoutWidgetVisibility({
        flatWidget: {
          conditionalAvailability: SALES_ROLE_NODE,
          conditionalAvailabilityExpression: 'device == "MOBILE"',
          conditionalDisplay: { device: 'DESKTOP' },
        },
        flatRoleMaps: FLAT_ROLE_MAPS,
        isWidgetConditionalAvailabilityEnabled: true,
      }),
    ).toEqual({ mode: 'CONDITIONS', device: null, roles: ['Sales'] });
  });

  it('returns EVERYONE when conditional availability is enabled and only legacy rules are set', () => {
    expect(
      getPageLayoutWidgetVisibility({
        flatWidget: {
          conditionalAvailability: null,
          conditionalAvailabilityExpression: 'device == "MOBILE"',
          conditionalDisplay: { device: 'DESKTOP' },
        },
        flatRoleMaps: FLAT_ROLE_MAPS,
        isWidgetConditionalAvailabilityEnabled: true,
      }),
    ).toEqual({ mode: 'EVERYONE' });
  });

  it('returns CUSTOM when conditional availability is enabled and the tree cannot be described', () => {
    expect(
      getPageLayoutWidgetVisibility({
        flatWidget: {
          conditionalAvailability: STAGE_IS_WON_NODE,
          conditionalAvailabilityExpression: 'device == "MOBILE"',
          conditionalDisplay: null,
        },
        flatRoleMaps: FLAT_ROLE_MAPS,
        isWidgetConditionalAvailabilityEnabled: true,
      }),
    ).toEqual({ mode: 'CUSTOM', conditionalAvailability: STAGE_IS_WON_NODE });
  });
});

describe('computePageLayoutWidgetVisibilityUpdateOrThrow', () => {
  it('changes nothing when visibility is not sent', () => {
    expect(
      computePageLayoutWidgetVisibilityUpdateOrThrow({
        visibility: undefined,
        isWidgetConditionalAvailabilityEnabled: false,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toEqual({});
  });

  it('clears every visibility column when visibility is null', () => {
    expect(
      computePageLayoutWidgetVisibilityUpdateOrThrow({
        visibility: null,
        isWidgetConditionalAvailabilityEnabled: false,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toEqual({
      conditionalAvailability: null,
      conditionalAvailabilityExpression: null,
      conditionalDisplay: null,
    });
  });

  it('writes device visibility and clears the legacy visibility columns', () => {
    expect(
      computePageLayoutWidgetVisibilityUpdateOrThrow({
        visibility: { device: 'MOBILE' },
        isWidgetConditionalAvailabilityEnabled: false,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toEqual({
      conditionalAvailability: buildDeviceConditionalEvaluationNode('MOBILE'),
      conditionalAvailabilityExpression: null,
      conditionalDisplay: null,
    });
  });

  it('refuses a visibility with neither device nor roles', () => {
    expect(() =>
      computePageLayoutWidgetVisibilityUpdateOrThrow({
        visibility: { roles: [] },
        isWidgetConditionalAvailabilityEnabled: true,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toThrow(
      'visibility needs device or roles; use null to show the widget to everyone.',
    );
  });

  it('refuses role visibility when conditional availability is not enabled', () => {
    expect(() =>
      computePageLayoutWidgetVisibilityUpdateOrThrow({
        visibility: { device: 'DESKTOP', roles: ['Sales'] },
        isWidgetConditionalAvailabilityEnabled: false,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toThrow(
      'Role-based visibility is not enabled in this workspace; only device is available.',
    );
  });

  it('refuses a role label that matches no assignable role', () => {
    expect(() =>
      computePageLayoutWidgetVisibilityUpdateOrThrow({
        visibility: { roles: ['Sales'] },
        isWidgetConditionalAvailabilityEnabled: true,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toThrow('Role "Sales" not found or not assignable to members.');
  });

  it.each(['Marketing', 'Agent only'])(
    'rejects role %s and lists assignable roles',
    (label) => {
      expect(() =>
        computePageLayoutWidgetVisibilityUpdateOrThrow({
          visibility: { roles: [label] },
          flatRoleMaps: FLAT_ROLE_MAPS,
          isWidgetConditionalAvailabilityEnabled: true,
        }),
      ).toThrow(
        `Role "${label}" not found or not assignable to members. Roles: Sales, Support.`,
      );
    },
  );

  it.each<{
    device?: ConditionalEvaluationDevice;
    roles: string[];
    expectedRoles: string[];
    expectedCondition: ConditionalEvaluationNode;
  }>([
    {
      device: 'MOBILE',
      roles: [],
      expectedRoles: [],
      expectedCondition: MOBILE_NODE,
    },
    {
      roles: ['Sales'],
      expectedRoles: ['Sales'],
      expectedCondition: SALES_ROLE_NODE,
    },
    {
      roles: ['Support', 'Sales', 'Support'],
      expectedRoles: ['Support', 'Sales'],
      expectedCondition: {
        type: 'GROUP',
        logicalOperator: 'OR',
        children: [SUPPORT_ROLE_NODE, SALES_ROLE_NODE],
      },
    },
    {
      device: 'MOBILE',
      roles: ['Support'],
      expectedRoles: ['Support'],
      expectedCondition: {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [SUPPORT_ROLE_NODE, MOBILE_NODE],
      },
    },
    {
      device: 'DESKTOP',
      roles: ['Sales', 'Support'],
      expectedRoles: ['Sales', 'Support'],
      expectedCondition: {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [SALES_OR_SUPPORT_NODE, DESKTOP_NODE],
      },
    },
  ])(
    'writes and reads visibility for $roles on $device',
    ({ device, roles, expectedRoles, expectedCondition }) => {
      const update = computePageLayoutWidgetVisibilityUpdateOrThrow({
        visibility: { device, roles },
        flatRoleMaps: FLAT_ROLE_MAPS,
        isWidgetConditionalAvailabilityEnabled: true,
      });

      expect(update.conditionalAvailability).toEqual(expectedCondition);
      expect(
        getPageLayoutWidgetVisibility({
          flatWidget: {
            conditionalAvailability: update.conditionalAvailability ?? null,
            conditionalAvailabilityExpression: null,
            conditionalDisplay: null,
          },
          flatRoleMaps: FLAT_ROLE_MAPS,
          isWidgetConditionalAvailabilityEnabled: true,
        }),
      ).toEqual({
        mode: 'CONDITIONS',
        roles: expectedRoles,
        device: device ?? null,
      });
    },
  );
});
