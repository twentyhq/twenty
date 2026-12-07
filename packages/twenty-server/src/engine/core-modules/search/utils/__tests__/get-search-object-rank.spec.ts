import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { getSearchObjectRank } from 'src/engine/core-modules/search/utils/get-search-object-rank';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

const buildFlatObjectMetadata = ({
  nameSingular,
  applicationUniversalIdentifier,
}: {
  nameSingular: string;
  applicationUniversalIdentifier: string;
}) =>
  getFlatObjectMetadataMock({
    universalIdentifier: nameSingular,
    nameSingular,
    applicationUniversalIdentifier,
  });

const buildStandardObject = (nameSingular: string) =>
  buildFlatObjectMetadata({
    nameSingular,
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  });

const buildCustomObject = (nameSingular: string) =>
  buildFlatObjectMetadata({
    nameSingular,
    applicationUniversalIdentifier: 'workspace-custom-application',
  });

describe('getSearchObjectRank', () => {
  it('gives person, company and opportunity full weight with their priority', () => {
    expect(getSearchObjectRank(buildStandardObject('person'))).toEqual({
      weight: 1,
      priorityRank: 5,
    });
    expect(getSearchObjectRank(buildStandardObject('company'))).toEqual({
      weight: 1,
      priorityRank: 4,
    });
    expect(getSearchObjectRank(buildStandardObject('opportunity'))).toEqual({
      weight: 1,
      priorityRank: 3,
    });
  });

  it('weighs notes and tasks down, with their priority', () => {
    expect(getSearchObjectRank(buildStandardObject('note'))).toEqual({
      weight: 0.7,
      priorityRank: 2,
    });
    expect(getSearchObjectRank(buildStandardObject('task'))).toEqual({
      weight: 0.7,
      priorityRank: 1,
    });
  });

  it('weighs other standard objects like notes and tasks, with no priority', () => {
    for (const nameSingular of [
      'workspaceMember',
      'inboxThread',
      'constructor',
    ]) {
      expect(getSearchObjectRank(buildStandardObject(nameSingular))).toEqual({
        weight: 0.7,
        priorityRank: 0,
      });
    }
  });

  it('gives custom objects full weight, ranked below opportunities on ties, whatever their name', () => {
    for (const nameSingular of ['account', 'note', 'constructor']) {
      expect(getSearchObjectRank(buildCustomObject(nameSingular))).toEqual({
        weight: 1,
        priorityRank: 2,
      });
    }
  });
});
