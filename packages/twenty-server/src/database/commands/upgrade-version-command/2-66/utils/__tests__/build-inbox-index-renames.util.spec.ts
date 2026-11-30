import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { buildInboxIndexRenames } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-index-renames.util';
import { renameFlatFieldMetadata } from 'src/database/commands/upgrade-version-command/2-66/utils/rename-flat-field-metadata.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatIndexMetadataMock } from 'src/engine/metadata-modules/flat-index-metadata/__mocks__/get-flat-index-metadata.mock';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { generateDeterministicIndexName } from 'src/engine/metadata-modules/index-metadata/utils/generate-deterministic-index-name';

const NOW = '2026-11-30T12:00:00.000Z';

const attachmentFlatObjectMetadata = getFlatObjectMetadataMock({
  id: '20202020-1111-4111-8111-111111111111',
  universalIdentifier: '20202020-1111-4111-8111-111111111112',
  nameSingular: 'attachment',
  namePlural: 'attachments',
  isCustom: false,
  fieldIds: [
    '20202020-2222-4222-8222-222222222221',
    '20202020-2222-4222-8222-222222222222',
  ],
  indexMetadataIds: [
    '20202020-3333-4333-8333-333333333331',
    '20202020-3333-4333-8333-333333333332',
  ],
});

const buildManyToOneFlatFieldMetadata = ({
  id,
  name,
}: {
  id: string;
  name: string;
}): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    id,
    universalIdentifier: id,
    name,
    label: name,
    type: FieldMetadataType.RELATION,
    objectMetadataId: attachmentFlatObjectMetadata.id,
    objectMetadataUniversalIdentifier:
      attachmentFlatObjectMetadata.universalIdentifier,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: `${name}Id`,
    },
    universalSettings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: `${name}Id`,
    },
  });

const threadFlatFieldMetadata = buildManyToOneFlatFieldMetadata({
  id: '20202020-2222-4222-8222-222222222221',
  name: 'targetAgentChatThread',
});

const movedAsideFlatFieldMetadata = buildManyToOneFlatFieldMetadata({
  id: '20202020-2222-4222-8222-222222222222',
  name: 'targetInboxThreadOld',
});

const computeIndexName = (columnName: string) =>
  generateDeterministicIndexName({
    flatObjectMetadata: attachmentFlatObjectMetadata,
    orderedIndexColumnNames: [columnName],
    isUnique: false,
    indexWhereClause: null,
  });

const buildFlatIndexMetadata = ({
  id,
  flatFieldMetadata,
  name,
}: {
  id: string;
  flatFieldMetadata: Pick<
    FlatFieldMetadata,
    'id' | 'universalIdentifier' | 'workspaceId'
  >;
  name: string;
}): FlatIndexMetadata =>
  getFlatIndexMetadataMock({
    id,
    universalIdentifier: id,
    name,
    objectMetadataId: attachmentFlatObjectMetadata.id,
    objectMetadataUniversalIdentifier:
      attachmentFlatObjectMetadata.universalIdentifier,
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    flatIndexFieldMetadatas: [
      {
        id: `${id.slice(0, -1)}9`,
        workspaceId: flatFieldMetadata.workspaceId,
        indexMetadataId: id,
        fieldMetadataId: flatFieldMetadata.id,
        order: 0,
        subFieldName: null,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
    universalFlatIndexFieldMetadatas: [
      {
        indexMetadataUniversalIdentifier: id,
        fieldMetadataUniversalIdentifier: flatFieldMetadata.universalIdentifier,
        order: 0,
        subFieldName: null,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
  });

const threadFlatIndexMetadata = buildFlatIndexMetadata({
  id: '20202020-3333-4333-8333-333333333331',
  flatFieldMetadata: threadFlatFieldMetadata,
  name: computeIndexName('targetAgentChatThreadId'),
});

const staleMovedAsideFlatIndexMetadata = buildFlatIndexMetadata({
  id: '20202020-3333-4333-8333-333333333332',
  flatFieldMetadata: movedAsideFlatFieldMetadata,
  name: computeIndexName('targetInboxThreadId'),
});

const buildFlatEntityMaps = <
  TFlatEntity extends
    | FlatObjectMetadata
    | FlatFieldMetadata
    | FlatIndexMetadata,
>(
  flatEntities: TFlatEntity[],
) =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

describe('buildInboxIndexRenames', () => {
  it('first frees a target name still held by the index of a field moved aside', () => {
    expect(
      buildInboxIndexRenames({
        flatObjectMetadataMaps: buildFlatEntityMaps([
          attachmentFlatObjectMetadata,
        ]),
        flatFieldMetadataMaps: buildFlatEntityMaps([
          threadFlatFieldMetadata,
          movedAsideFlatFieldMetadata,
        ]),
        flatIndexMaps: buildFlatEntityMaps([
          threadFlatIndexMetadata,
          staleMovedAsideFlatIndexMetadata,
        ]),
        inboxRelationFlatFieldMetadataUpdates: [
          renameFlatFieldMetadata({
            flatFieldMetadata: threadFlatFieldMetadata,
            name: 'targetInboxThread',
            now: NOW,
          }),
        ],
      }),
    ).toEqual([
      {
        indexMetadataId: staleMovedAsideFlatIndexMetadata.id,
        fromName: computeIndexName('targetInboxThreadId'),
        toName: computeIndexName('targetInboxThreadOldId'),
      },
      {
        indexMetadataId: threadFlatIndexMetadata.id,
        fromName: computeIndexName('targetAgentChatThreadId'),
        toName: computeIndexName('targetInboxThreadId'),
      },
    ]);
  });
});
