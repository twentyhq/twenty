import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { getObjectPriorityRank } from 'src/engine/core-modules/search/utils/get-object-priority-rank';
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

describe('getObjectPriorityRank', () => {
  it('uses the priority map for standard objects', () => {
    expect(getObjectPriorityRank(buildStandardObject('person'))).toBe(2);
    expect(getObjectPriorityRank(buildStandardObject('company'))).toBe(2);
    expect(getObjectPriorityRank(buildStandardObject('opportunity'))).toBe(2);
    expect(getObjectPriorityRank(buildStandardObject('note'))).toBe(1);
    expect(getObjectPriorityRank(buildStandardObject('task'))).toBe(1);
  });

  it('ranks standard objects missing from the priority map last', () => {
    expect(getObjectPriorityRank(buildStandardObject('workspaceMember'))).toBe(
      0,
    );
    expect(getObjectPriorityRank(buildStandardObject('inboxThread'))).toBe(0);
  });

  it('gives custom objects the people and companies priority whatever their name', () => {
    expect(getObjectPriorityRank(buildCustomObject('account'))).toBe(2);
    expect(getObjectPriorityRank(buildCustomObject('agentChatThread'))).toBe(2);
    expect(getObjectPriorityRank(buildCustomObject('constructor'))).toBe(2);
  });
});
