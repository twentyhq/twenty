import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { LEGACY_AVATAR_FIELD_METADATA_TYPE } from 'src/engine/metadata-modules/field-metadata/constants/legacy-avatar-field-metadata-type.constant';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatObjectMetadataMaps } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata-maps.type';
import { fromObjectMetadataEntityToFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/from-object-metadata-entity-to-flat-object-metadata.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const FLAT_OBJECT_METADATA_ROWS_REQUIREMENT = {
  objectMetadata: true,
  application: ['id', 'universalIdentifier'],
  fieldMetadata: {
    columns: ['id', 'universalIdentifier', 'type'],
    groupBy: ['objectMetadataId'],
  },
  index: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['objectMetadataId'],
  },
  view: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['objectMetadataId'],
  },
  objectPermission: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['objectMetadataId'],
  },
  fieldPermission: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['objectMetadataId'],
  },
  rowLevelPermissionRule: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['objectMetadataId'],
  },
  searchFieldMetadata: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['objectMetadataId'],
  },
  pageLayout: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['objectMetadataId'],
  },
  commandMenuItem: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['navigationTargetObjectMetadataId'],
  },
  navigationMenuItem: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['targetObjectMetadataId'],
  },
} as const;

@Injectable()
@WorkspaceCache('flatObjectMetadataMaps', { packingPonderation: 6 })
export class WorkspaceFlatObjectMetadataMapCacheService extends MetadataFlatEntityMapsCacheProvider<'objectMetadata'> {
  override readonly rowsRequirement = FLAT_OBJECT_METADATA_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_OBJECT_METADATA_ROWS_REQUIREMENT
  >): FlatObjectMetadataMaps {
    const {
      objectMetadata: objectMetadatas,
      application: applications,
      fieldMetadata: fieldMetadatas,
      index: indexMetadatas,
      view: views,
      objectPermission: objectPermissions,
      fieldPermission: fieldPermissions,
      rowLevelPermissionRule: rowLevelPermissionRules,
      searchFieldMetadata: searchFieldMetadatas,
      pageLayout: pageLayouts,
      commandMenuItem: commandMenuItems,
      navigationMenuItem: navigationMenuItems,
    } = rows;

    const applicationIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(applications);
    const fieldMetadataIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(fieldMetadatas.rows);

    const flatObjectMetadataMaps = createEmptyFlatEntityMaps();

    for (const objectMetadataEntity of objectMetadatas) {
      const flatObjectMetadata = fromObjectMetadataEntityToFlatObjectMetadata({
        entity: {
          ...objectMetadataEntity,
          // TODO(@bosiraphael): remove with the same check of the field maps cache
          fields: (
            fieldMetadatas.byObjectMetadataId.get(objectMetadataEntity.id) || []
          ).filter(({ type }) => type !== LEGACY_AVATAR_FIELD_METADATA_TYPE),
          indexMetadatas:
            indexMetadatas.byObjectMetadataId.get(objectMetadataEntity.id) ||
            [],
          views: views.byObjectMetadataId.get(objectMetadataEntity.id) || [],
          objectPermissions:
            objectPermissions.byObjectMetadataId.get(objectMetadataEntity.id) ||
            [],
          fieldPermissions:
            fieldPermissions.byObjectMetadataId.get(objectMetadataEntity.id) ||
            [],
          rowLevelPermissionRules:
            rowLevelPermissionRules.byObjectMetadataId.get(
              objectMetadataEntity.id,
            ) || [],
          searchFieldMetadatas:
            searchFieldMetadatas.byObjectMetadataId.get(
              objectMetadataEntity.id,
            ) || [],
          pageLayouts:
            pageLayouts.byObjectMetadataId.get(objectMetadataEntity.id) || [],
          commandMenuItems:
            commandMenuItems.byNavigationTargetObjectMetadataId.get(
              objectMetadataEntity.id,
            ) || [],
          navigationMenuItems:
            navigationMenuItems.byTargetObjectMetadataId.get(
              objectMetadataEntity.id,
            ) || [],
        },
        applicationIdToUniversalIdentifierMap,
        fieldMetadataIdToUniversalIdentifierMap,
      });

      addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
        flatEntity: flatObjectMetadata,
        flatEntityMapsToMutate: flatObjectMetadataMaps,
      });
    }

    return flatObjectMetadataMaps;
  }
}
