import { getObjectSettingsFormAiContext } from '@/settings/data-model/objects/forms/utils/getObjectSettingsFormAiContext';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');

describe('getObjectSettingsFormAiContext', () => {
  it('should give the names, labels and color of the existing objects', () => {
    expect(
      getObjectSettingsFormAiContext({ objectMetadataItems: [company] }),
    ).toEqual({
      existingObjects: [
        {
          nameSingular: company.nameSingular,
          namePlural: company.namePlural,
          labelSingular: company.labelSingular,
          labelPlural: company.labelPlural,
          color: company.color,
        },
      ],
    });
  });
});
