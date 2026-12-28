import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { buildSlimRecordResults } from 'src/engine/core-modules/record-crud/utils/build-slim-record-results.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

const MEMBER_ID = '20202020-0000-4000-8000-000000000001';
const SECOND_MEMBER_ID = '20202020-0000-4000-8000-000000000002';

const buildContext = (names = ['owner', 'targetClient', 'restricted']) => ({
  flatObjectMetadata: getFlatObjectMetadataMock({
    universalIdentifier: 'source',
    fieldIds: names,
  }),
  flatFieldMetadataMaps: {
    universalIdentifiersByApplicationId: {},
    universalIdentifierById: Object.fromEntries(
      names.map((name) => [name, name]),
    ),
    byUniversalIdentifier: Object.fromEntries(
      names.map((name) => [
        name,
        getFlatFieldMetadataMock({
          name,
          id: name,
          objectMetadataId: 'source',
          universalIdentifier: name,
          type:
            name === 'targetClient'
              ? FieldMetadataType.MORPH_RELATION
              : FieldMetadataType.RELATION,
          settings: { relationType: RelationType.MANY_TO_ONE },
        }),
      ]),
    ),
  },
  selectedFields: {
    fields: Object.fromEntries(
      names
        .filter((name) => name !== 'restricted')
        .map((name) => [`${name}Id`, true]),
    ),
    aggregates: [],
    relations: {},
  },
});

describe('buildSlimRecordResults', () => {
  it('reports returned link IDs even when batch results arrive in a different order', () => {
    const results = buildSlimRecordResults({
      context: buildContext(),
      records: [
        { id: 'second', targetClientId: SECOND_MEMBER_ID },
        { id: 'first', targetClientId: MEMBER_ID },
      ],
      inputs: [
        { targetClientId: MEMBER_ID },
        { targetClientId: SECOND_MEMBER_ID },
      ],
    });

    expect(results.map(({ savedLinks }) => savedLinks)).toEqual([
      { targetClientId: SECOND_MEMBER_ID },
      { targetClientId: MEMBER_ID },
    ]);
  });

  it('distinguishes an empty owner from an unverified link and hides unselected fields', () => {
    const [result] = buildSlimRecordResults({
      context: buildContext(),
      records: [{ id: 'record', ownerId: null, restrictedId: MEMBER_ID }],
      inputs: [{ targetClientId: MEMBER_ID, restrictedId: MEMBER_ID }],
    });

    expect(result).toEqual({
      id: 'record',
      displayName: 'record',
      savedLinks: { ownerId: 'empty', targetClientId: 'unverified' },
    });
  });

  it('reports a nested relation only from its returned foreign key', () => {
    const [result] = buildSlimRecordResults({
      context: buildContext(),
      records: [{ id: 'record', ownerId: SECOND_MEMBER_ID }],
      inputs: [{ owner: { connect: { id: MEMBER_ID } } }],
    });

    expect(result.savedLinks).toEqual({ ownerId: SECOND_MEMBER_ID });
  });

  it('limits unsolicited links and prioritizes explicitly written columns', () => {
    const names = Array.from({ length: 12 }, (_, index) => `link${index}`);
    const [result] = buildSlimRecordResults({
      context: buildContext(names),
      records: [{ id: 'record', link11Id: MEMBER_ID }],
      inputs: [{ link11Id: MEMBER_ID }],
    });

    expect(result.savedLinks).toHaveProperty('link11Id', MEMBER_ID);
    expect(Object.keys(result.savedLinks ?? {})).toHaveLength(6);
    expect(result.additionalLinksUnverified).toBe(true);
  });
});
