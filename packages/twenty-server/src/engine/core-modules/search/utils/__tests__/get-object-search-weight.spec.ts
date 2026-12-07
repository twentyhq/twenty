import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { getObjectSearchWeight } from 'src/engine/core-modules/search/utils/get-object-search-weight';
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

describe('getObjectSearchWeight', () => {
  it('gives people, companies and opportunities full weight', () => {
    expect(getObjectSearchWeight(buildStandardObject('person'))).toBe(1);
    expect(getObjectSearchWeight(buildStandardObject('company'))).toBe(1);
    expect(getObjectSearchWeight(buildStandardObject('opportunity'))).toBe(1);
  });

  it('weighs notes and tasks down', () => {
    expect(getObjectSearchWeight(buildStandardObject('note'))).toBe(0.7);
    expect(getObjectSearchWeight(buildStandardObject('task'))).toBe(0.7);
  });

  it('weighs other standard objects down the most', () => {
    expect(getObjectSearchWeight(buildStandardObject('workspaceMember'))).toBe(
      0.5,
    );
    expect(getObjectSearchWeight(buildStandardObject('constructor'))).toBe(0.5);
  });

  it('gives custom objects full weight whatever their name', () => {
    expect(getObjectSearchWeight(buildCustomObject('account'))).toBe(1);
    expect(getObjectSearchWeight(buildCustomObject('note'))).toBe(1);
    expect(getObjectSearchWeight(buildCustomObject('constructor'))).toBe(1);
  });
});
