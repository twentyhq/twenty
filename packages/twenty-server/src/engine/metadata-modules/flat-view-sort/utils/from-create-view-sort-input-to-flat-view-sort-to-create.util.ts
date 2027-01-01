import { trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties } from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { type CreateViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/create-view-sort.input';
import { ViewSortDirection } from 'twenty-shared/types';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type UniversalFlatViewSort } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-sort.type';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';

export const fromCreateViewSortInputToFlatViewSortToCreate = ({
  createViewSortInput: rawCreateViewSortInput,
  flatApplication,
  flatFieldMetadataMaps,
  flatViewMaps,
}: {
  createViewSortInput: CreateViewSortInput;
  flatApplication: FlatApplication;
} & Pick<
  AllFlatEntityMaps,
  'flatViewMaps' | 'flatFieldMetadataMaps'
>): UniversalFlatViewSort & {
  id: string;
} => {
  const {
    viewId,
    fieldMetadataId,
    relationTargetFieldMetadataId,
    ...createViewSortInput
  } = trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties(
    rawCreateViewSortInput,
    ['fieldMetadataId', 'id', 'viewId', 'relationTargetFieldMetadataId'],
  );

  const createdAt = new Date().toISOString();
  const viewSortId = createViewSortInput.id ?? v7();

  const {
    fieldMetadataUniversalIdentifier,
    viewUniversalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier,
  } = resolveEntityRelationUniversalIdentifiers({
    metadataName: 'viewSort',
    foreignKeyValues: {
      fieldMetadataId,
      viewId,
      relationTargetFieldMetadataId,
    },
    flatEntityMaps: {
      flatFieldMetadataMaps,
      flatViewMaps,
    },
  });

  return {
    id: viewSortId,
    fieldMetadataUniversalIdentifier,
    viewUniversalIdentifier,
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
    isActive: true,
    universalOverrides: null,
    universalIdentifier: createViewSortInput.universalIdentifier ?? v4(),
    direction: createViewSortInput.direction ?? ViewSortDirection.ASC,
    subFieldName: createViewSortInput.subFieldName ?? null,
    relationTargetFieldMetadataUniversalIdentifier,
    applicationUniversalIdentifier: flatApplication.universalIdentifier,
  };
};
