import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { buildInboxNameCollisionFlatFieldMetadataUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-name-collision-flat-field-metadata-updates.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

const NOW = '2026-11-30T12:00:00.000Z';
const OBJECT_METADATA_ID = '20202020-1111-4111-8111-111111111111';
const OBJECT_METADATA_UNIVERSAL_IDENTIFIER =
  '20202020-2222-4222-8222-222222222222';

const buildObjectFlatFieldMetadata = (
  overrides: Pick<FlatFieldMetadata, 'universalIdentifier' | 'name' | 'type'> &
    Partial<FlatFieldMetadata>,
): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    objectMetadataId: OBJECT_METADATA_ID,
    objectMetadataUniversalIdentifier: OBJECT_METADATA_UNIVERSAL_IDENTIFIER,
    label: overrides.name,
    ...overrides,
  });

const buildManyToOneSettings = (name: string) => ({
  relationType: RelationType.MANY_TO_ONE,
  joinColumnName: `${name}Id`,
});

const inboxThreadTargetsFlatFieldMetadata = buildObjectFlatFieldMetadata({
  universalIdentifier: '20202020-3333-4333-8333-333333333331',
  name: 'inboxThreadTargets',
  type: FieldMetadataType.RELATION,
  settings: { relationType: RelationType.ONE_TO_MANY },
  universalSettings: { relationType: RelationType.ONE_TO_MANY },
});

const buildFlatFieldMetadataMaps = (flatFieldMetadatas: FlatFieldMetadata[]) =>
  flatFieldMetadatas.reduce<FlatEntityMaps<FlatFieldMetadata>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

describe('buildInboxNameCollisionFlatFieldMetadataUpdates', () => {
  it('skips a suffix whose composite column another field already uses', () => {
    const collidingFlatFieldMetadata = buildObjectFlatFieldMetadata({
      universalIdentifier: '20202020-3333-4333-8333-333333333334',
      name: 'inboxThreadTargets',
      type: FieldMetadataType.FULL_NAME,
    });
    const textFlatFieldMetadata = buildObjectFlatFieldMetadata({
      universalIdentifier: '20202020-3333-4333-8333-333333333335',
      name: 'inboxThreadTargetsOldFirstName',
      type: FieldMetadataType.TEXT,
    });

    const [renamedFlatFieldMetadata, ...otherUpdates] =
      buildInboxNameCollisionFlatFieldMetadataUpdates({
        flatFieldMetadataMaps: buildFlatFieldMetadataMaps([
          collidingFlatFieldMetadata,
          textFlatFieldMetadata,
        ]),
        inboxRelationFlatFieldMetadataUpdates: [
          inboxThreadTargetsFlatFieldMetadata,
        ],
        now: NOW,
      });

    expect(otherUpdates).toEqual([]);
    expect(renamedFlatFieldMetadata).toMatchObject({
      universalIdentifier: collidingFlatFieldMetadata.universalIdentifier,
      name: 'inboxThreadTargetsOld2',
    });
  });

  it('skips a suffix whose join column another field already uses', () => {
    const collidingFlatFieldMetadata = buildObjectFlatFieldMetadata({
      universalIdentifier: '20202020-3333-4333-8333-333333333332',
      name: 'inboxThreadTargets',
      type: FieldMetadataType.RELATION,
      settings: buildManyToOneSettings('inboxThreadTargets'),
      universalSettings: buildManyToOneSettings('inboxThreadTargets'),
    });
    const textFlatFieldMetadata = buildObjectFlatFieldMetadata({
      universalIdentifier: '20202020-3333-4333-8333-333333333333',
      name: 'inboxThreadTargetsOldId',
      type: FieldMetadataType.TEXT,
    });

    const [renamedFlatFieldMetadata, ...otherUpdates] =
      buildInboxNameCollisionFlatFieldMetadataUpdates({
        flatFieldMetadataMaps: buildFlatFieldMetadataMaps([
          collidingFlatFieldMetadata,
          textFlatFieldMetadata,
        ]),
        inboxRelationFlatFieldMetadataUpdates: [
          inboxThreadTargetsFlatFieldMetadata,
        ],
        now: NOW,
      });

    expect(otherUpdates).toEqual([]);
    expect(renamedFlatFieldMetadata).toMatchObject({
      universalIdentifier: collidingFlatFieldMetadata.universalIdentifier,
      name: 'inboxThreadTargetsOld2',
      label: 'inboxThreadTargets (Old) 2',
      universalSettings: { joinColumnName: 'inboxThreadTargetsOld2Id' },
    });
  });
});
