import { trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { type CreatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/create-page-layout-filter.input';

export type FromCreatePageLayoutFilterInputToFlatPageLayoutFilterToCreateArgs =
  {
    createPageLayoutFilterInput: CreatePageLayoutFilterInput;
    workspaceId: string;
    flatApplication: FlatApplication;
  } & Pick<AllFlatEntityMaps, 'flatPageLayoutMaps' | 'flatFieldMetadataMaps'>;

export const fromCreatePageLayoutFilterInputToFlatPageLayoutFilterToCreate = ({
  createPageLayoutFilterInput: rawCreatePageLayoutFilterInput,
  workspaceId,
  flatApplication,
  flatPageLayoutMaps,
  flatFieldMetadataMaps,
}: FromCreatePageLayoutFilterInputToFlatPageLayoutFilterToCreateArgs): FlatPageLayoutFilter => {
  const createPageLayoutFilterInput =
    trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties(
      rawCreatePageLayoutFilterInput,
      ['label'],
    );

  const createdAt = new Date().toISOString();
  const pageLayoutFilterId = v4();

  const { pageLayoutUniversalIdentifier, fieldMetadataUniversalIdentifier } =
    resolveEntityRelationUniversalIdentifiers({
      flatEntityMaps: {
        flatPageLayoutMaps,
        flatFieldMetadataMaps,
      },
      foreignKeyValues: {
        pageLayoutId: createPageLayoutFilterInput.pageLayoutId,
        fieldMetadataId: createPageLayoutFilterInput.fieldMetadataId,
      },
      metadataName: 'pageLayoutFilter',
    });

  return {
    id: pageLayoutFilterId,
    label: createPageLayoutFilterInput.label,
    icon: createPageLayoutFilterInput.icon ?? null,
    position: createPageLayoutFilterInput.position ?? 0,
    defaultValue: createPageLayoutFilterInput.defaultValue ?? null,
    isActive: true,
    pageLayoutId: createPageLayoutFilterInput.pageLayoutId,
    pageLayoutUniversalIdentifier,
    fieldMetadataId: createPageLayoutFilterInput.fieldMetadataId,
    fieldMetadataUniversalIdentifier,
    workspaceId,
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
    universalIdentifier: pageLayoutFilterId,
    applicationId: flatApplication.id,
    applicationUniversalIdentifier: flatApplication.universalIdentifier,
    overrides: null,
  };
};
