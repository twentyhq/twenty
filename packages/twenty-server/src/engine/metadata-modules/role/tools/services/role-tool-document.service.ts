import { Injectable } from '@nestjs/common';

import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { ROLE_DOCUMENT_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS } from 'src/engine/metadata-modules/role/constants/role-document-dependency-flat-entity-maps-keys.constant';
import { type SaveRoleInput } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleToolFlatEntityMaps } from 'src/engine/metadata-modules/role/tools/types/role-tool-flat-entity-maps.type';
import { toRoleDetails } from 'src/engine/metadata-modules/role/tools/utils/to-role-details.util';
import { fromFlatRoleToRoleManifest } from 'src/engine/metadata-modules/role/utils/from-flat-role-to-role-manifest.util';
import { RowLevelPermissionPredicateService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-predicate.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export type RoleToolDocuments = {
  flatRoles: FlatRole[];
  flatEntityMaps: RoleToolFlatEntityMaps;
  toManifest: (flatRole: FlatRole) => RoleManifest;
  toDetails: (flatRole: FlatRole) => SaveRoleInput & { isEditable: boolean };
};

@Injectable()
export class RoleToolDocumentService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly rowLevelPermissionPredicateService: RowLevelPermissionPredicateService,
  ) {}

  async load(workspaceId: string): Promise<RoleToolDocuments> {
    const [flatEntityMaps, hasRowLevelPermissionFeature] = await Promise.all([
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        ...ROLE_DOCUMENT_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS,
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
        'flatPermissionFlagMaps',
        'flatApplicationMaps',
      ]),
      this.rowLevelPermissionPredicateService.hasRowLevelPermissionFeature(
        workspaceId,
      ),
    ]);
    const toManifest = (flatRole: FlatRole) =>
      fromFlatRoleToRoleManifest({
        flatRole,
        flatEntityMaps,
        hasRowLevelPermissionFeature,
      });

    return {
      flatRoles: Object.values(
        flatEntityMaps.flatRoleMaps.byUniversalIdentifier,
      )
        .filter(isDefined)
        .filter(({ isSystemSideEffect }) => !isSystemSideEffect)
        .sort((left, right) => left.label.localeCompare(right.label)),
      flatEntityMaps,
      toManifest,
      toDetails: (flatRole) =>
        toRoleDetails({
          id: flatRole.id,
          isEditable: flatRole.isEditable,
          roleManifest: toManifest(flatRole),
          flatEntityMaps,
        }),
    };
  }
}
