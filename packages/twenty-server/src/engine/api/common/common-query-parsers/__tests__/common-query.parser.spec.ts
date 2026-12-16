import { FieldMetadataType, OrderByDirection } from 'twenty-shared/types';

import { CommonQueryParser } from 'src/engine/api/common/common-query-parsers/common-query.parser';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

describe('CommonQueryParser.getOrderByRawSQL', () => {
  const OBJECT_ID = 'opportunity-object-id';

  const priorityField = getFlatFieldMetadataMock({
    id: 'priority-field-id',
    universalIdentifier: 'priority-field-id',
    objectMetadataId: OBJECT_ID,
    type: FieldMetadataType.SELECT,
    name: 'priority',
  });

  const stageField = getFlatFieldMetadataMock({
    id: 'stage-field-id',
    universalIdentifier: 'stage-field-id',
    objectMetadataId: OBJECT_ID,
    type: FieldMetadataType.TEXT,
    name: 'stage',
  });

  const fields = [priorityField, stageField];

  const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> = {
    byUniversalIdentifier: Object.fromEntries(
      fields.map((field) => [field.universalIdentifier, field]),
    ),
    universalIdentifierById: Object.fromEntries(
      fields.map((field) => [field.id, field.universalIdentifier]),
    ),
    universalIdentifiersByApplicationId: {},
  };

  const flatObjectMetadata = getFlatObjectMetadataMock({
    id: OBJECT_ID,
    universalIdentifier: OBJECT_ID,
    nameSingular: 'opportunity',
    namePlural: 'opportunities',
    fieldIds: fields.map((field) => field.id),
  });

  const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> = {
    byUniversalIdentifier: { [OBJECT_ID]: flatObjectMetadata },
    universalIdentifierById: { [OBJECT_ID]: OBJECT_ID },
    universalIdentifiersByApplicationId: {},
  };

  it('orders select fields natively so they follow option position, like cursors', () => {
    const commonQueryParser = new CommonQueryParser({
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    const { orderByRawSQL } = commonQueryParser.getOrderByRawSQL({
      orderBy: [
        { priority: OrderByDirection.AscNullsFirst },
        { stage: OrderByDirection.AscNullsFirst },
      ],
      objectNameSingular: 'opportunity',
    });

    expect(orderByRawSQL).toBe(
      'ORDER BY "opportunity"."priority" ASC NULLS FIRST, LOWER("opportunity"."stage") ASC NULLS FIRST',
    );
  });
});
