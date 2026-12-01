import {
  buildCurrentRoleConditionalEvaluationNode,
  buildDeviceConditionalEvaluationNode,
  type ConditionalEvaluationDevice,
} from 'twenty-shared/conditional-evaluation';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { buildPageLayoutWidgetConditionalAvailability } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-conditional-availability.util';
import { getPageLayoutWidgetVisibility } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-visibility.util';

const SALES_ROLE_UNIVERSAL_IDENTIFIER = '11111111-1111-4111-8111-111111111111';
const SUPPORT_ROLE_UNIVERSAL_IDENTIFIER =
  '22222222-2222-4222-8222-222222222222';

const buildFlatRole = ({
  id,
  universalIdentifier,
  label,
}: Pick<FlatRole, 'id' | 'universalIdentifier' | 'label'>): FlatRole => ({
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
  canBeAssignedToUsers: true,
  canBeAssignedToAgents: false,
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

const FLAT_ROLES = [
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
];

const FLAT_ROLE_MAPS = FLAT_ROLES.reduce<FlatRoleMaps>(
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

type RoundTripCase = {
  title: string;
  device: ConditionalEvaluationDevice | undefined;
  roleUniversalIdentifiers: string[];
  expectedRoles: string[];
};

describe('buildPageLayoutWidgetConditionalAvailability', () => {
  it('returns the device node when only a device is given', () => {
    expect(
      buildPageLayoutWidgetConditionalAvailability({
        device: 'MOBILE',
        roleUniversalIdentifiers: [],
      }),
    ).toEqual({
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: { type: 'VARIABLE', path: 'device' },
      right: { type: 'LITERAL', value: 'MOBILE' },
    });
  });

  it('returns the role node when only one role is given', () => {
    expect(
      buildPageLayoutWidgetConditionalAvailability({
        device: undefined,
        roleUniversalIdentifiers: [SALES_ROLE_UNIVERSAL_IDENTIFIER],
      }),
    ).toEqual({
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
      right: { type: 'LITERAL', value: SALES_ROLE_UNIVERSAL_IDENTIFIER },
    });
  });

  it('returns an OR group of role nodes when several roles are given', () => {
    expect(
      buildPageLayoutWidgetConditionalAvailability({
        device: undefined,
        roleUniversalIdentifiers: [
          SALES_ROLE_UNIVERSAL_IDENTIFIER,
          SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
        ],
      }),
    ).toEqual({
      type: 'GROUP',
      logicalOperator: 'OR',
      children: [SALES_ROLE_NODE, SUPPORT_ROLE_NODE],
    });
  });

  it('returns an AND group of the role group and the device when roles and a device are given', () => {
    expect(
      buildPageLayoutWidgetConditionalAvailability({
        device: 'DESKTOP',
        roleUniversalIdentifiers: [
          SALES_ROLE_UNIVERSAL_IDENTIFIER,
          SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
        ],
      }),
    ).toEqual({
      type: 'GROUP',
      logicalOperator: 'AND',
      children: [
        {
          type: 'GROUP',
          logicalOperator: 'OR',
          children: [SALES_ROLE_NODE, SUPPORT_ROLE_NODE],
        },
        buildDeviceConditionalEvaluationNode('DESKTOP'),
      ],
    });
  });

  it('returns an AND group of the role node and the device when one role and a device are given', () => {
    expect(
      buildPageLayoutWidgetConditionalAvailability({
        device: 'MOBILE',
        roleUniversalIdentifiers: [SUPPORT_ROLE_UNIVERSAL_IDENTIFIER],
      }),
    ).toEqual({
      type: 'GROUP',
      logicalOperator: 'AND',
      children: [
        SUPPORT_ROLE_NODE,
        buildDeviceConditionalEvaluationNode('MOBILE'),
      ],
    });
  });

  it.each<RoundTripCase>([
    {
      title: 'a device',
      device: 'MOBILE',
      roleUniversalIdentifiers: [],
      expectedRoles: [],
    },
    {
      title: 'one role',
      device: undefined,
      roleUniversalIdentifiers: [SALES_ROLE_UNIVERSAL_IDENTIFIER],
      expectedRoles: ['Sales'],
    },
    {
      title: 'two roles',
      device: undefined,
      roleUniversalIdentifiers: [
        SALES_ROLE_UNIVERSAL_IDENTIFIER,
        SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
      ],
      expectedRoles: ['Sales', 'Support'],
    },
    {
      title: 'one role and a device',
      device: 'DESKTOP',
      roleUniversalIdentifiers: [SUPPORT_ROLE_UNIVERSAL_IDENTIFIER],
      expectedRoles: ['Support'],
    },
    {
      title: 'two roles and a device',
      device: 'DESKTOP',
      roleUniversalIdentifiers: [
        SALES_ROLE_UNIVERSAL_IDENTIFIER,
        SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
      ],
      expectedRoles: ['Sales', 'Support'],
    },
  ])(
    'reads back the same device and role labels for $title',
    ({ device, roleUniversalIdentifiers, expectedRoles }) => {
      const conditionalAvailability =
        buildPageLayoutWidgetConditionalAvailability({
          device,
          roleUniversalIdentifiers,
        });

      expect(
        getPageLayoutWidgetVisibility({
          flatWidget: {
            conditionalAvailability,
            conditionalAvailabilityExpression: null,
            conditionalDisplay: null,
          },
          flatRoleMaps: FLAT_ROLE_MAPS,
          isWidgetConditionalAvailabilityEnabled: true,
        }),
      ).toEqual({
        mode: 'CONDITIONS',
        device: device ?? null,
        roles: expectedRoles,
      });
    },
  );
});
