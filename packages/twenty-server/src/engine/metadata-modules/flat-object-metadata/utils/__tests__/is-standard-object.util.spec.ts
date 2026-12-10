import { buildFlatObjectMetadataMapsByName } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/build-flat-object-metadata-maps-by-name.mock';
import { isStandardObject } from 'src/engine/metadata-modules/flat-object-metadata/utils/is-standard-object.util';

describe('isStandardObject', () => {
  it('recognises the standard object', () => {
    expect(
      isStandardObject({
        flatObjectMetadataMaps: buildFlatObjectMetadataMapsByName({
          standardObjectNames: ['callParticipant'],
        }),
        nameSingular: 'callParticipant',
      }),
    ).toBe(true);
  });

  it('rejects a custom object holding the name of the standard object', () => {
    expect(
      isStandardObject({
        flatObjectMetadataMaps: buildFlatObjectMetadataMapsByName({
          customObjectNames: ['callParticipant'],
        }),
        nameSingular: 'callParticipant',
      }),
    ).toBe(false);
  });

  it('rejects a workspace that has no object of that name', () => {
    expect(
      isStandardObject({
        flatObjectMetadataMaps: buildFlatObjectMetadataMapsByName({
          standardObjectNames: ['person'],
        }),
        nameSingular: 'callParticipant',
      }),
    ).toBe(false);
  });
});
