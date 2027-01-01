import { getRolePermissionFlagUniversalIdentifier } from 'twenty-shared/application';
import { v7 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { type CreateRolePermissionFlagInput } from 'src/engine/metadata-modules/role-permission-flag/dtos/create-role-permission-flag.input';
import { type UniversalFlatRolePermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-permission-flag.type';

export const fromCreateRolePermissionFlagInputToFlatRolePermissionFlagToCreate =
  ({
    createRolePermissionFlagInput,
    flatApplication,
    flatPermissionFlagMaps,
    flatRoleMaps,
  }: {
    createRolePermissionFlagInput: CreateRolePermissionFlagInput;
    flatApplication: FlatApplication;
  } & Pick<
    AllFlatEntityMaps,
    'flatPermissionFlagMaps' | 'flatRoleMaps'
  >): UniversalFlatRolePermissionFlag & {
    id: string;
  } => {
    const { roleId, permissionFlagId } = createRolePermissionFlagInput;
    const now = new Date().toISOString();

    const { permissionFlagUniversalIdentifier, roleUniversalIdentifier } =
      resolveEntityRelationUniversalIdentifiers({
        metadataName: 'rolePermissionFlag',
        foreignKeyValues: { permissionFlagId, roleId },
        flatEntityMaps: { flatPermissionFlagMaps, flatRoleMaps },
      });

    return {
      id: v7(),
      universalIdentifier: getRolePermissionFlagUniversalIdentifier({
        applicationUniversalIdentifier: flatApplication.universalIdentifier,
        roleUniversalIdentifier,
        permissionFlagUniversalIdentifier,
      }),
      applicationUniversalIdentifier: flatApplication.universalIdentifier,
      permissionFlagUniversalIdentifier,
      roleUniversalIdentifier,
      scope: 'ALL_ITEMS',
      workflowUniversalIdentifier: null,
      inboxChannelUniversalIdentifier: null,
      agentUniversalIdentifier: null,
      viewUniversalIdentifier: null,
      pageLayoutUniversalIdentifier: null,
      createdAt: now,
      updatedAt: now,
    };
  };
