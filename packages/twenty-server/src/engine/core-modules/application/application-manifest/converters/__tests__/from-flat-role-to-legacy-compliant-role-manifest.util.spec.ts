import {
  normalizeLegacyCompliantRoleManifest,
  type ObjectRecordsPermissionsManifest,
  type LegacyCompliantRoleManifest,
} from 'twenty-shared/application';

import { fromFlatRoleToLegacyCompliantRoleManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-role-to-legacy-compliant-role-manifest.util';
import { fromRoleManifestToUniversalFlatRole } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-role.util';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { compareTwoFlatEntity } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/compare-two-universal-flat-entity.util';

const APP_UID = '11111111-1111-4111-8111-111111111111';
const ROLE_UID = '22222222-2222-4222-8222-222222222222';
const OBJECT_UID = '33333333-3333-4333-8333-333333333333';
const OBJECT_PERMISSION_UID = '44444444-4444-4444-8444-444444444444';
const PERMISSION_FLAG_UID = '55555555-5555-4555-8555-555555555555';
const NOW = '2026-09-14T10:00:00.000Z';

const ALL_RECORDS_PERMISSIONS = {
  canReadAllRecords: true,
  canCreateAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
};

const ROLE_MANIFEST: LegacyCompliantRoleManifest = {
  universalIdentifier: ROLE_UID,
  label: 'Support',
  description: 'Handles tickets',
  icon: 'IconHeadset',
  canUpdateAllSettings: false,
  canAccessAllTools: true,
  canAccessAllAgentChatChannels: false,
  canBeAssignedToUsers: true,
  canBeAssignedToAgents: false,
  canBeAssignedToApiKeys: true,
  recordsPermissions: ALL_RECORDS_PERMISSIONS,
};

const OBJECT_RECORDS_PERMISSIONS_MANIFEST: ObjectRecordsPermissionsManifest = {
  universalIdentifier: OBJECT_PERMISSION_UID,
  objectUniversalIdentifier: OBJECT_UID,
  canReadAllRecords: true,
};

const forward = (roleManifest: LegacyCompliantRoleManifest) =>
  fromRoleManifestToUniversalFlatRole({
    roleManifest: normalizeLegacyCompliantRoleManifest({
      role: roleManifest,
      applicationUniversalIdentifier: APP_UID,
    }),
    applicationUniversalIdentifier: APP_UID,
    now: NOW,
  });

describe('fromFlatRoleToLegacyCompliantRoleManifest', () => {
  it('round-trips an inbox grant through the same stored switch as a legacy grant', () => {
    const { canAccessAllAgentChatChannels: _legacyAccess, ...role } =
      ROLE_MANIFEST;
    const legacy = { ...role, canAccessAllAgentChatChannels: true };
    const flatRole = forward({ ...role, canAccessAllInboxChannels: true });

    expect(flatRole).toEqual(forward(legacy));
    expect(fromFlatRoleToLegacyCompliantRoleManifest({ flatRole })).toEqual(
      legacy,
    );
    expect(forward(role).canAccessAllAgentChatChannels).toBe(false);
  });

  it('should reproduce the manifest after a forward then an inverse conversion', () => {
    expect(
      fromFlatRoleToLegacyCompliantRoleManifest({
        flatRole: forward(ROLE_MANIFEST),
      }),
    ).toEqual(ROLE_MANIFEST);
  });

  it('should reproduce the flat entity after an inverse then a forward conversion', () => {
    const flatRole: UniversalFlatRole = {
      ...forward(ROLE_MANIFEST),
      description: null,
      icon: null,
      canUpdateAllSettings: true,
      canBeAssignedToAgents: true,
      canBeAssignedToApiKeys: false,
    };

    expect(
      compareTwoFlatEntity({
        fromUniversalFlatEntity: flatRole,
        toUniversalFlatEntity: forward(
          fromFlatRoleToLegacyCompliantRoleManifest({ flatRole }),
        ),
        metadataName: 'role',
      }),
    ).toBeUndefined();
  });

  it('should omit the description and icon of a role stored without them', () => {
    const {
      description: _description,
      icon: _icon,
      ...manifestWithoutDescriptionAndIcon
    } = ROLE_MANIFEST;

    expect(
      fromFlatRoleToLegacyCompliantRoleManifest({
        flatRole: forward(manifestWithoutDescriptionAndIcon),
      }),
    ).toStrictEqual(manifestWithoutDescriptionAndIcon);
  });

  it('should nest its permissions and omit the empty collections', () => {
    expect(
      fromFlatRoleToLegacyCompliantRoleManifest({
        flatRole: forward(ROLE_MANIFEST),
        children: {
          objectsRecordsPermissions: [OBJECT_RECORDS_PERMISSIONS_MANIFEST],
          rowLevelPermissionPredicates: [],
          permissionFlagUniversalIdentifiers: [PERMISSION_FLAG_UID],
        },
      }),
    ).toStrictEqual({
      ...ROLE_MANIFEST,
      recordsPermissions: {
        ...ALL_RECORDS_PERMISSIONS,
        objects: [OBJECT_RECORDS_PERMISSIONS_MANIFEST],
      },
      permissionFlagUniversalIdentifiers: [PERMISSION_FLAG_UID],
    });
  });
});
