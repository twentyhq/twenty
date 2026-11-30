import { IDENTIFIER_MAX_CHAR_LENGTH } from 'twenty-shared/metadata';

import { buildInboxNameCollisionFlatObjectMetadataUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-name-collision-flat-object-metadata-updates.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const NOW = '2026-11-30T12:00:00.000Z';

describe('buildInboxNameCollisionFlatObjectMetadataUpdates', () => {
  it('keeps names and labels within the identifier length after adding the suffix', () => {
    const longNamePlural = `inboxThreads${'x'.repeat(IDENTIFIER_MAX_CHAR_LENGTH - 'inboxThreads'.length)}`;
    const longLabel = 'L'.repeat(IDENTIFIER_MAX_CHAR_LENGTH);
    const collidingFlatObjectMetadata = getFlatObjectMetadataMock({
      universalIdentifier: '20202020-4444-4444-8444-444444444441',
      nameSingular: 'inboxThread',
      namePlural: longNamePlural,
      labelSingular: longLabel,
      labelPlural: longLabel,
    });

    const [renamedFlatObjectMetadata] =
      buildInboxNameCollisionFlatObjectMetadataUpdates({
        flatObjectMetadataMaps:
          addFlatEntityToFlatEntityMapsOrThrow<FlatObjectMetadata>({
            flatEntity: collidingFlatObjectMetadata,
            flatEntityMaps: createEmptyFlatEntityMaps(),
          }),
        now: NOW,
      });

    expect(renamedFlatObjectMetadata).toMatchObject({
      nameSingular: 'inboxThreadOld',
      namePlural: `${longNamePlural.slice(0, IDENTIFIER_MAX_CHAR_LENGTH - 3)}Old`,
      labelSingular: `${longLabel.slice(0, IDENTIFIER_MAX_CHAR_LENGTH - 6)} (Old)`,
    });
    expect(renamedFlatObjectMetadata.namePlural).toHaveLength(
      IDENTIFIER_MAX_CHAR_LENGTH,
    );
  });
});
