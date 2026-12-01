import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { resolveAssignableRoleUniversalIdentifiersOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-assignable-role-universal-identifiers-or-throw.util';

const SALES_ROLE_UNIVERSAL_IDENTIFIER = '11111111-1111-4111-8111-111111111111';
const SUPPORT_ROLE_UNIVERSAL_IDENTIFIER =
  '22222222-2222-4222-8222-222222222222';
const API_BOT_ROLE_UNIVERSAL_IDENTIFIER =
  '33333333-3333-4333-8333-333333333333';

const buildFlatRole = ({
  id,
  universalIdentifier,
  label,
  canBeAssignedToUsers,
}: Pick<
  FlatRole,
  'id' | 'universalIdentifier' | 'label' | 'canBeAssignedToUsers'
>): FlatRole => ({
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
    canBeAssignedToUsers: true,
  }),
  buildFlatRole({
    id: '88888888-8888-4888-8888-888888888888',
    universalIdentifier: SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
    label: 'Support',
    canBeAssignedToUsers: true,
  }),
  buildFlatRole({
    id: '99999999-9999-4999-8999-999999999999',
    universalIdentifier: API_BOT_ROLE_UNIVERSAL_IDENTIFIER,
    label: 'API Bot',
    canBeAssignedToUsers: false,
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

describe('resolveAssignableRoleUniversalIdentifiersOrThrow', () => {
  it('resolves role labels to universal identifiers in input order', () => {
    expect(
      resolveAssignableRoleUniversalIdentifiersOrThrow({
        roleLabels: ['Support', 'Sales'],
        flatRoleMaps: FLAT_ROLE_MAPS,
      }),
    ).toEqual([
      SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
      SALES_ROLE_UNIVERSAL_IDENTIFIER,
    ]);
  });

  it('resolves a repeated role label once', () => {
    expect(
      resolveAssignableRoleUniversalIdentifiersOrThrow({
        roleLabels: ['Sales', 'Support', 'Sales'],
        flatRoleMaps: FLAT_ROLE_MAPS,
      }),
    ).toEqual([
      SALES_ROLE_UNIVERSAL_IDENTIFIER,
      SUPPORT_ROLE_UNIVERSAL_IDENTIFIER,
    ]);
  });

  it('refuses a role that cannot be assigned to members and lists the assignable labels', () => {
    expect(() =>
      resolveAssignableRoleUniversalIdentifiersOrThrow({
        roleLabels: ['Sales', 'API Bot'],
        flatRoleMaps: FLAT_ROLE_MAPS,
      }),
    ).toThrow(
      'Role "API Bot" not found or not assignable to members. Roles: Sales, Support.',
    );
  });

  it('refuses an unknown role label', () => {
    expect(() =>
      resolveAssignableRoleUniversalIdentifiersOrThrow({
        roleLabels: ['Marketing'],
        flatRoleMaps: FLAT_ROLE_MAPS,
      }),
    ).toThrow(
      'Role "Marketing" not found or not assignable to members. Roles: Sales, Support.',
    );
  });
});
