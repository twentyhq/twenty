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
  it('puts person, company and opportunity in the top group with their priority', () => {
    expect(getSearchObjectRank(buildStandardObject('person'))).toEqual({
      groupRank: 1,
      priorityRank: 5,
    });
    expect(getSearchObjectRank(buildStandardObject('opportunity'))).toEqual({
      groupRank: 1,
      priorityRank: 3,
    });
  });

  it('puts notes and tasks in the bottom group with their priority', () => {
    expect(getSearchObjectRank(buildStandardObject('note'))).toEqual({
      groupRank: 0,
      priorityRank: 2,
    });
    expect(getSearchObjectRank(buildStandardObject('task'))).toEqual({
      groupRank: 0,
      priorityRank: 1,
    });
  });

  it('puts other standard objects in the bottom group with no priority', () => {
    expect(getSearchObjectRank(buildStandardObject('workspaceMember'))).toEqual(
      { groupRank: 0, priorityRank: 0 },
    );
    expect(getSearchObjectRank(buildStandardObject('inboxThread'))).toEqual({
      groupRank: 0,
      priorityRank: 0,
    });
  });

  it('puts custom objects in the top group below opportunities whatever their name', () => {
    for (const nameSingular of ['account', 'agentChatThread', 'constructor']) {
      expect(getSearchObjectRank(buildCustomObject(nameSingular))).toEqual({
        groupRank: 1,
        priorityRank: 2,
      });
    }
  });
});
