import { isNonEmptyString } from '@sniptt/guards';
import { IconBox, IconBuildingSkyscraper, IconUser } from 'twenty-ui/icon';

import { buildSettingsObjectSearchEntries } from '@/settings/search/utils/buildSettingsObjectSearchEntries';

const ICONS_BY_KEY: Record<string, typeof IconBox> = {
  IconBuildingSkyscraper,
  IconUser,
};

const getIcon = (iconKey?: string | null) =>
  (isNonEmptyString(iconKey) ? ICONS_BY_KEY[iconKey] : undefined) ?? IconBox;

describe('buildSettingsObjectSearchEntries', () => {
  it('should index each object under Data model, found by its singular label and linking to its settings page', () => {
    expect(
      buildSettingsObjectSearchEntries({
        objectMetadataItems: [
          {
            namePlural: 'companies',
            labelSingular: 'Company',
            labelPlural: 'Companies',
            icon: 'IconBuildingSkyscraper',
          },
          {
            namePlural: 'people',
            labelSingular: 'Person',
            labelPlural: 'People',
            icon: 'IconUser',
          },
        ],
        dataModelPageLabel: 'Data model',
        getIcon,
      }),
    ).toEqual([
      {
        id: 'objects/companies',
        label: 'Companies',
        keywords: ['Company'],
        breadcrumb: ['Data model'],
        Icon: IconBuildingSkyscraper,
        link: '/settings/objects/companies',
      },
      {
        id: 'objects/people',
        label: 'People',
        keywords: ['Person'],
        breadcrumb: ['Data model'],
        Icon: IconUser,
        link: '/settings/objects/people',
      },
    ]);
  });
});
