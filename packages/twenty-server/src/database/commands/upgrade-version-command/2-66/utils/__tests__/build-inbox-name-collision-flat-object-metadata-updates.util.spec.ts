import { IDENTIFIER_MAX_CHAR_LENGTH } from 'twenty-shared/metadata';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { buildInboxNameCollisionFlatObjectMetadataUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-name-collision-flat-object-metadata-updates.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const NOW = '2026-11-30T12:00:00.000Z';

const buildFlatEntityMaps = <
  TFlatEntity extends FlatObjectMetadata | FlatFieldMetadata,
>(
  flatEntities: TFlatEntity[],
) =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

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
        flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
        flatIndexMaps: createEmptyFlatEntityMaps(),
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

  it('skips a suffix whose system relation name is already a field of the relation host', () => {
    const attachmentFlatObjectMetadata = getFlatObjectMetadataMock({
      id: '20202020-1111-4111-8111-111111111111',
      universalIdentifier: '20202020-1111-4111-8111-111111111112',
      nameSingular: 'attachment',
      namePlural: 'attachments',
      fieldIds: [
        '20202020-2222-4222-8222-222222222221',
        '20202020-2222-4222-8222-222222222222',
      ],
    });
    const collidingFlatObjectMetadata = getFlatObjectMetadataMock({
      id: '20202020-1111-4111-8111-111111111113',
      universalIdentifier: '20202020-1111-4111-8111-111111111114',
      nameSingular: 'inboxThread',
      namePlural: 'inboxThreads',
      fieldIds: ['20202020-2222-4222-8222-222222222223'],
    });
    const systemMorphRelationFlatFieldMetadata = getFlatFieldMetadataMock({
      id: '20202020-2222-4222-8222-222222222221',
      universalIdentifier: '20202020-2222-4222-8222-222222222221',
      name: 'targetInboxThread',
      label: 'Attached to',
      type: FieldMetadataType.MORPH_RELATION,
      isSystemSideEffect: true,
      morphId: '20202020-4444-4444-8444-444444444444',
      objectMetadataId: attachmentFlatObjectMetadata.id,
      objectMetadataUniversalIdentifier:
        attachmentFlatObjectMetadata.universalIdentifier,
      relationTargetObjectMetadataId: collidingFlatObjectMetadata.id,
      relationTargetFieldMetadataId: '20202020-2222-4222-8222-222222222223',
      settings: {
        relationType: RelationType.MANY_TO_ONE,
        joinColumnName: 'targetInboxThreadId',
      },
      universalSettings: {
        relationType: RelationType.MANY_TO_ONE,
        joinColumnName: 'targetInboxThreadId',
      },
    });
    const takenFlatFieldMetadata = getFlatFieldMetadataMock({
      id: '20202020-2222-4222-8222-222222222222',
      universalIdentifier: '20202020-2222-4222-8222-222222222222',
      name: 'targetInboxThreadOld',
      label: 'Target inbox thread (Old)',
      type: FieldMetadataType.TEXT,
      objectMetadataId: attachmentFlatObjectMetadata.id,
      objectMetadataUniversalIdentifier:
        attachmentFlatObjectMetadata.universalIdentifier,
    });
    const reverseRelationFlatFieldMetadata = getFlatFieldMetadataMock({
      id: '20202020-2222-4222-8222-222222222223',
      universalIdentifier: '20202020-2222-4222-8222-222222222223',
      name: 'attachments',
      label: 'Attachments',
      type: FieldMetadataType.RELATION,
      objectMetadataId: collidingFlatObjectMetadata.id,
      objectMetadataUniversalIdentifier:
        collidingFlatObjectMetadata.universalIdentifier,
      relationTargetObjectMetadataId: attachmentFlatObjectMetadata.id,
      relationTargetFieldMetadataId: systemMorphRelationFlatFieldMetadata.id,
      settings: { relationType: RelationType.ONE_TO_MANY },
      universalSettings: { relationType: RelationType.ONE_TO_MANY },
    });

    const [renamedFlatObjectMetadata, ...otherUpdates] =
      buildInboxNameCollisionFlatObjectMetadataUpdates({
        flatObjectMetadataMaps: buildFlatEntityMaps([
          attachmentFlatObjectMetadata,
          collidingFlatObjectMetadata,
        ]),
        flatFieldMetadataMaps: buildFlatEntityMaps([
          systemMorphRelationFlatFieldMetadata,
          takenFlatFieldMetadata,
          reverseRelationFlatFieldMetadata,
        ]),
        flatIndexMaps: createEmptyFlatEntityMaps(),
        now: NOW,
      });

    expect(otherUpdates).toEqual([]);
    expect(renamedFlatObjectMetadata).toMatchObject({
      universalIdentifier: collidingFlatObjectMetadata.universalIdentifier,
      nameSingular: 'inboxThreadOld2',
      namePlural: 'inboxThreadsOld2',
    });
  });
});
