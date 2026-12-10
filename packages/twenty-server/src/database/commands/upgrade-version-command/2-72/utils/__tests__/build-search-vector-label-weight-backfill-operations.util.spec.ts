import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';

import { buildSearchVectorLabelWeightBackfillOperations } from 'src/database/commands/upgrade-version-command/2-72/utils/build-search-vector-label-weight-backfill-operations.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';

const CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = 'custom-application';

const buildMaps = <TFlatEntity extends { universalIdentifier: string }>(
  flatEntities: TFlatEntity[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    flatEntities.map((flatEntity) => [
      flatEntity.universalIdentifier,
      flatEntity,
    ]),
  ),
  universalIdentifierById: {},
  universalIdentifiersByApplicationId: {},
});

const buildObject = ({
  nameSingular,
  applicationUniversalIdentifier,
  labelIdentifierFieldMetadataUniversalIdentifier,
  isSearchable = true,
}: {
  nameSingular: string;
  applicationUniversalIdentifier: string;
  labelIdentifierFieldMetadataUniversalIdentifier: string;
  isSearchable?: boolean;
}) =>
  getFlatObjectMetadataMock({
    universalIdentifier: nameSingular,
    nameSingular,
    applicationUniversalIdentifier,
    labelIdentifierFieldMetadataUniversalIdentifier,
    isSearchable,
  });

const buildField = ({
  universalIdentifier,
  type,
}: {
  universalIdentifier: string;
  type: FieldMetadataType;
}) =>
  getFlatFieldMetadataMock({
    universalIdentifier,
    objectMetadataId: 'object-id',
    type,
    name: universalIdentifier,
  });

const buildSearchField = ({
  objectUniversalIdentifier,
  fieldUniversalIdentifier,
}: {
  objectUniversalIdentifier: string;
  fieldUniversalIdentifier: string;
}): FlatSearchFieldMetadata => ({
  id: fieldUniversalIdentifier,
  universalIdentifier: `${fieldUniversalIdentifier}-search`,
  objectMetadataId: objectUniversalIdentifier,
  objectMetadataUniversalIdentifier: objectUniversalIdentifier,
  fieldMetadataId: fieldUniversalIdentifier,
  fieldMetadataUniversalIdentifier: fieldUniversalIdentifier,
  tsVectorFieldMetadataId: `${objectUniversalIdentifier}-search-vector`,
  tsVectorFieldMetadataUniversalIdentifier: `${objectUniversalIdentifier}-search-vector`,
  position: 0,
  isSystemSideEffect: true,
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application-universal-identifier',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
});

const flatObjectMetadataMaps = buildMaps([
  buildObject({
    nameSingular: 'person',
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    labelIdentifierFieldMetadataUniversalIdentifier: 'person-name',
  }),
  buildObject({
    nameSingular: 'pet',
    applicationUniversalIdentifier: CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    labelIdentifierFieldMetadataUniversalIdentifier: 'pet-name',
  }),
  buildObject({
    nameSingular: 'company',
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    labelIdentifierFieldMetadataUniversalIdentifier: 'company-name',
  }),
  buildObject({
    nameSingular: 'invoice',
    applicationUniversalIdentifier: CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    labelIdentifierFieldMetadataUniversalIdentifier: 'invoice-amount',
  }),
  buildObject({
    nameSingular: 'timelineActivity',
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    labelIdentifierFieldMetadataUniversalIdentifier: 'timeline-activity-name',
    isSearchable: false,
  }),
]) as FlatEntityMaps<FlatObjectMetadata>;

const flatFieldMetadataMaps = buildMaps([
  buildField({
    universalIdentifier: 'person-name',
    type: FieldMetadataType.FULL_NAME,
  }),
  buildField({
    universalIdentifier: 'person-search-vector',
    type: FieldMetadataType.TS_VECTOR,
  }),
  buildField({ universalIdentifier: 'pet-name', type: FieldMetadataType.TEXT }),
  buildField({
    universalIdentifier: 'pet-search-vector',
    type: FieldMetadataType.TS_VECTOR,
  }),
  buildField({
    universalIdentifier: 'company-domain-name',
    type: FieldMetadataType.LINKS,
  }),
  buildField({
    universalIdentifier: 'company-search-vector',
    type: FieldMetadataType.TS_VECTOR,
  }),
  buildField({
    universalIdentifier: 'invoice-amount',
    type: FieldMetadataType.NUMBER,
  }),
  buildField({
    universalIdentifier: 'invoice-search-vector',
    type: FieldMetadataType.TS_VECTOR,
  }),
  buildField({
    universalIdentifier: 'timeline-activity-name',
    type: FieldMetadataType.TEXT,
  }),
  buildField({
    universalIdentifier: 'timelineActivity-search-vector',
    type: FieldMetadataType.TS_VECTOR,
  }),
]) as FlatEntityMaps<FlatFieldMetadata>;

const buildRebuildAction = (universalIdentifier: string) => ({
  type: 'update',
  metadataName: 'fieldMetadata',
  universalIdentifier,
  update: {},
  rebuildSearchVector: true,
});

describe('buildSearchVectorLabelWeightBackfillOperations', () => {
  it('should rebuild the search vector of objects whose label identifier is a search field', () => {
    const flatSearchFieldMetadataMaps = buildMaps([
      buildSearchField({
        objectUniversalIdentifier: 'person',
        fieldUniversalIdentifier: 'person-name',
      }),
      buildSearchField({
        objectUniversalIdentifier: 'pet',
        fieldUniversalIdentifier: 'pet-name',
      }),
    ]) as FlatEntityMaps<FlatSearchFieldMetadata>;

    expect(
      buildSearchVectorLabelWeightBackfillOperations({
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatSearchFieldMetadataMaps,
      }),
    ).toEqual([
      {
        tableName: 'person',
        action: buildRebuildAction('person-search-vector'),
      },
      { tableName: '_pet', action: buildRebuildAction('pet-search-vector') },
    ]);
  });

  it('should skip objects whose search fields do not include the label identifier', () => {
    const flatSearchFieldMetadataMaps = buildMaps([
      buildSearchField({
        objectUniversalIdentifier: 'company',
        fieldUniversalIdentifier: 'company-domain-name',
      }),
    ]) as FlatEntityMaps<FlatSearchFieldMetadata>;

    expect(
      buildSearchVectorLabelWeightBackfillOperations({
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatSearchFieldMetadataMaps,
      }),
    ).toEqual([]);
  });

  it('should skip objects that are not searchable', () => {
    const flatSearchFieldMetadataMaps = buildMaps([
      buildSearchField({
        objectUniversalIdentifier: 'timelineActivity',
        fieldUniversalIdentifier: 'timeline-activity-name',
      }),
    ]) as FlatEntityMaps<FlatSearchFieldMetadata>;

    expect(
      buildSearchVectorLabelWeightBackfillOperations({
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatSearchFieldMetadataMaps,
      }),
    ).toEqual([]);
  });

  it('should skip a label identifier whose type is not searchable', () => {
    const flatSearchFieldMetadataMaps = buildMaps([
      buildSearchField({
        objectUniversalIdentifier: 'invoice',
        fieldUniversalIdentifier: 'invoice-amount',
      }),
    ]) as FlatEntityMaps<FlatSearchFieldMetadata>;

    expect(
      buildSearchVectorLabelWeightBackfillOperations({
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatSearchFieldMetadataMaps,
      }),
    ).toEqual([]);
  });
});
