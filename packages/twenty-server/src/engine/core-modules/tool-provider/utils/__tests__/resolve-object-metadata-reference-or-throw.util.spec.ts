import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { resolveObjectMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-object-metadata-reference-or-throw.util';

const OPPORTUNITY_OBJECT_METADATA_ID = '20202020-0000-4000-8000-000000000001';

const opportunity = getFlatObjectMetadataMock({
  id: OPPORTUNITY_OBJECT_METADATA_ID,
  universalIdentifier: 'opportunity',
  nameSingular: 'opportunity',
  namePlural: 'opportunities',
});

const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> = {
  byUniversalIdentifier: { [opportunity.universalIdentifier]: opportunity },
  universalIdentifierById: {
    [opportunity.id]: opportunity.universalIdentifier,
  },
  universalIdentifiersByApplicationId: {},
};

describe('resolveObjectMetadataReferenceOrThrow', () => {
  it('returns the id when one is given, without looking up the name', () => {
    expect(
      resolveObjectMetadataReferenceOrThrow({
        objectMetadataId: 'explicit-id',
        objectName: 'unknown',
        flatObjectMetadataMaps,
      }),
    ).toBe('explicit-id');
  });

  it.each(['opportunity', 'opportunities'])(
    'resolves the name "%s" to the object id',
    (objectName) => {
      expect(
        resolveObjectMetadataReferenceOrThrow({
          objectName,
          flatObjectMetadataMaps,
        }),
      ).toBe(OPPORTUNITY_OBJECT_METADATA_ID);
    },
  );

  it('names the argument to provide when neither is given', () => {
    expect(() =>
      resolveObjectMetadataReferenceOrThrow({
        flatObjectMetadataMaps,
        argumentName: 'targetObjectName',
      }),
    ).toThrow("Provide targetObjectName, or the object's id.");
  });

  it('points to list_object_metadata_names when the name is unknown', () => {
    expect(() =>
      resolveObjectMetadataReferenceOrThrow({
        objectName: 'invoice',
        flatObjectMetadataMaps,
      }),
    ).toThrow(
      'Object "invoice" not found. list_object_metadata_names lists the objects of this workspace.',
    );
  });
});
