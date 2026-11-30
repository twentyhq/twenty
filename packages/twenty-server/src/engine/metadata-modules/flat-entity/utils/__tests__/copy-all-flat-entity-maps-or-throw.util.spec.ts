import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { copyAllFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/copy-all-flat-entity-maps-or-throw.util';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';

const buildFlatViewField = ({
  universalIdentifier,
  applicationId,
}: {
  universalIdentifier: string;
  applicationId: string;
}): FlatViewField =>
  ({
    id: `${universalIdentifier}-id`,
    universalIdentifier,
    applicationId,
  }) as FlatViewField;

const buildSourceAllFlatEntityMaps = (): AllFlatEntityMaps => {
  const firstAppViewField = buildFlatViewField({
    universalIdentifier: 'first-app-view-field',
    applicationId: 'first-app',
  });
  const secondAppViewField = buildFlatViewField({
    universalIdentifier: 'second-app-view-field',
    applicationId: 'second-app',
  });

  return {
    ...createEmptyAllFlatEntityMaps(),
    flatViewFieldMaps: {
      byUniversalIdentifier: {
        [firstAppViewField.universalIdentifier]: firstAppViewField,
        [secondAppViewField.universalIdentifier]: secondAppViewField,
      },
      universalIdentifierById: {
        [firstAppViewField.id]: firstAppViewField.universalIdentifier,
        [secondAppViewField.id]: secondAppViewField.universalIdentifier,
      },
      universalIdentifiersByApplicationId: {
        'first-app': [firstAppViewField.universalIdentifier],
        'second-app': [secondAppViewField.universalIdentifier],
      },
    },
  };
};

describe('copyAllFlatEntityMapsOrThrow', () => {
  it('should keep the entities of every application', () => {
    const sourceAllFlatEntityMaps = buildSourceAllFlatEntityMaps();

    const copiedAllFlatEntityMaps = copyAllFlatEntityMapsOrThrow({
      metadataNames: ['viewField'],
      fromAllFlatEntityMaps: sourceAllFlatEntityMaps,
    });

    expect(copiedAllFlatEntityMaps.flatViewFieldMaps).toEqual(
      sourceAllFlatEntityMaps.flatViewFieldMaps,
    );
  });

  it('should leave the source maps untouched when the copy is mutated', () => {
    const sourceAllFlatEntityMaps = buildSourceAllFlatEntityMaps();
    const sourceSnapshot = structuredClone(
      sourceAllFlatEntityMaps.flatViewFieldMaps,
    );

    const { flatViewFieldMaps: copiedFlatViewFieldMaps } =
      copyAllFlatEntityMapsOrThrow({
        metadataNames: ['viewField'],
        fromAllFlatEntityMaps: sourceAllFlatEntityMaps,
      });

    delete copiedFlatViewFieldMaps?.byUniversalIdentifier[
      'first-app-view-field'
    ];
    delete copiedFlatViewFieldMaps?.universalIdentifierById[
      'first-app-view-field-id'
    ];
    copiedFlatViewFieldMaps?.universalIdentifiersByApplicationId[
      'second-app'
    ]?.splice(0, 1);

    expect(sourceAllFlatEntityMaps.flatViewFieldMaps).toEqual(sourceSnapshot);
  });

  it('should throw when the maps of a requested metadata name are missing', () => {
    expect(() =>
      copyAllFlatEntityMapsOrThrow({
        metadataNames: ['viewField'],
        fromAllFlatEntityMaps: {},
      }),
    ).toThrow();
  });
});
