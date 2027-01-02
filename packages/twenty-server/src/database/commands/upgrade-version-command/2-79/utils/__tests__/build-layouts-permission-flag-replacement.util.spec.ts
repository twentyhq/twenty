import { type TwentyPermissionFlag } from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  PermissionFlagType,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';

import { LAYOUTS_PERMISSION_FLAG_REPLACEMENTS } from 'src/database/commands/upgrade-version-command/2-79/constants/layouts-permission-flag-replacements.constant';
import { buildLayoutsPermissionFlagReplacement } from 'src/database/commands/upgrade-version-command/2-79/utils/build-layouts-permission-flag-replacement.util';

const CUSTOM_APPLICATION = '20202020-1111-4111-8111-111111111111';
const INSTALLED_APPLICATION = '20202020-2222-4222-8222-222222222222';

type HeldFlag = {
  role: string;
  permissionFlag: TwentyPermissionFlag;
  application?: string;
};

const toMaps = <TEntity extends { id: string; universalIdentifier: string }>(
  entities: TEntity[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    entities.map((entity) => [entity.universalIdentifier, entity]),
  ),
  universalIdentifierById: Object.fromEntries(
    entities.map(({ id, universalIdentifier }) => [id, universalIdentifier]),
  ),
  universalIdentifiersByApplicationId: {},
});

const buildReplacement = ({
  heldFlags,
  availableFlags = LAYOUTS_PERMISSION_FLAG_REPLACEMENTS,
}: {
  heldFlags: HeldFlag[];
  availableFlags?: TwentyPermissionFlag[];
}) => {
  const { flatEntityToCreate, flatEntityToDelete } =
    buildLayoutsPermissionFlagReplacement({
      workspaceCustomFlatApplication: {
        universalIdentifier: CUSTOM_APPLICATION,
      },
      flatPermissionFlagMaps: toMaps(
        availableFlags.map((permissionFlag) => ({
          id: `${permissionFlag}-id`,
          universalIdentifier:
            TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag],
        })),
      ),
      flatRoleMaps: toMaps([
        { id: 'sales-id', universalIdentifier: 'sales', isEditable: true },
        { id: 'grant-id', universalIdentifier: 'grant', isEditable: false },
      ]),
      flatRolePermissionFlagMaps: toMaps(
        heldFlags.map(
          ({ role, permissionFlag, application = CUSTOM_APPLICATION }) => ({
            id: `${role}-${permissionFlag}`,
            universalIdentifier: `${role}-${permissionFlag}`,
            scope: 'ALL_ITEMS',
            roleId: `${role}-id`,
            roleUniversalIdentifier: role,
            applicationUniversalIdentifier: application,
            permissionFlagUniversalIdentifier:
              TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag],
          }),
        ),
      ),
    } as unknown as Parameters<
      typeof buildLayoutsPermissionFlagReplacement
    >[0]);

  return {
    created: flatEntityToCreate.map(
      ({ roleUniversalIdentifier, permissionFlagUniversalIdentifier }) => [
        roleUniversalIdentifier,
        permissionFlagUniversalIdentifier,
      ],
    ),
    deleted: flatEntityToDelete.map(({ id }) => id),
  };
};

const NOTHING = { created: [], deleted: [] };

describe('buildLayoutsPermissionFlagReplacement', () => {
  it('should give a role the actions it does not hold yet', () => {
    expect(
      buildReplacement({
        heldFlags: [
          { role: 'sales', permissionFlag: PermissionFlagType.LAYOUTS },
          { role: 'sales', permissionFlag: ItemPermissionFlag.PAGE_UPDATE },
        ],
      }),
    ).toEqual({
      created: LAYOUTS_PERMISSION_FLAG_REPLACEMENTS.filter(
        (permissionFlag) => permissionFlag !== ItemPermissionFlag.PAGE_UPDATE,
      ).map((permissionFlag) => [
        'sales',
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag],
      ]),
      deleted: ['sales-LAYOUTS'],
    });
  });

  it('should leave roles without LAYOUTS and the roles of apps alone', () => {
    expect(
      buildReplacement({
        heldFlags: [
          { role: 'sales', permissionFlag: PermissionFlagType.VIEWS },
          { role: 'grant', permissionFlag: PermissionFlagType.LAYOUTS },
          {
            role: 'sales',
            permissionFlag: PermissionFlagType.LAYOUTS,
            application: INSTALLED_APPLICATION,
          },
        ],
      }),
    ).toEqual(NOTHING);
  });

  it('should keep LAYOUTS when the workspace lacks one of the actions', () => {
    expect(
      buildReplacement({
        heldFlags: [
          { role: 'sales', permissionFlag: PermissionFlagType.LAYOUTS },
        ],
        availableFlags: LAYOUTS_PERMISSION_FLAG_REPLACEMENTS.slice(1),
      }),
    ).toEqual(NOTHING);
  });
});
