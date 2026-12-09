import { type MessageDescriptor } from '@lingui/core';
import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconBox, IconBuildingSkyscraper, IconUser } from 'twenty-ui/icon';

import { buildSettingsObjectSearchEntries } from '@/settings/search/utils/buildSettingsObjectSearchEntries';
import { searchSettingsEntries } from '@/settings/search/utils/searchSettingsEntries';

const ICONS_BY_KEY: Record<string, typeof IconBox> = {
  IconBuildingSkyscraper,
  IconUser,
};

const getIcon = (iconKey?: string | null) =>
  (isNonEmptyString(iconKey) ? ICONS_BY_KEY[iconKey] : undefined) ?? IconBox;

const translate = (descriptor: MessageDescriptor) => descriptor.message ?? '';

const COMPANY_OBJECT = {
  namePlural: 'companies',
  nameSingular: 'company',
  labelSingular: 'Company',
  labelPlural: 'Companies',
  icon: 'IconBuildingSkyscraper',
  isRemote: false,
  isSystem: false,
  isUIEditable: true,
  fields: [
    { name: 'people', isSystem: false, type: FieldMetadataType.RELATION },
  ],
};

const buildEntries = ({
  objectMetadataItems = [COMPANY_OBJECT],
  isDDLLocked = false,
  hasRequiredAccess = () => true,
}: Partial<Parameters<typeof buildSettingsObjectSearchEntries>[0]> = {}) =>
  buildSettingsObjectSearchEntries({
    objectMetadataItems,
    dataModelPageLabel: 'Data model',
    isDDLLocked,
    hasRequiredAccess,
    translate,
    getIcon,
  });

const getLinks = (entries: ReturnType<typeof buildEntries>) =>
  entries.map(({ link }) => link);

describe('buildSettingsObjectSearchEntries', () => {
  it('should index the object, its tabs and their sections under Data model, linking to each of them', () => {
    const entries = buildEntries();

    expect(
      entries.map(
        ({ label, keywords, breadcrumb, breadcrumbKeywords, Icon, link }) => ({
          label,
          keywords,
          breadcrumb,
          breadcrumbKeywords,
          Icon,
          link,
        }),
      ),
    ).toEqual([
      {
        label: 'Companies',
        keywords: ['Company'],
        breadcrumb: ['Data model'],
        breadcrumbKeywords: [],
        Icon: IconBuildingSkyscraper,
        link: '/settings/objects/companies',
      },
      expect.objectContaining({
        label: 'Fields',
        breadcrumb: ['Data model', 'Companies'],
        link: '/settings/objects/companies#fields',
      }),
      expect.objectContaining({
        label: 'Relations',
        breadcrumb: ['Data model', 'Companies', 'Fields'],
        breadcrumbKeywords: ['Company'],
        Icon: IconBuildingSkyscraper,
        link: '/settings/objects/companies#fields/relations',
      }),
      expect.objectContaining({
        label: 'Settings',
        link: '/settings/objects/companies#settings',
      }),
      expect.objectContaining({
        label: 'About',
        link: '/settings/objects/companies#settings/about',
      }),
      expect.objectContaining({
        label: 'Options',
        link: '/settings/objects/companies#settings/options',
      }),
      expect.objectContaining({
        label: 'Related records',
        link: '/settings/objects/companies#settings/related-records',
      }),
      expect.objectContaining({
        label: 'Validation rules',
        breadcrumb: ['Data model', 'Companies', 'Settings'],
        link: '/settings/objects/companies#settings/validation-rules',
      }),
      expect.objectContaining({
        label: 'Advanced',
        keywords: ['Edit translations', 'Configure search', 'Manage indexes'],
        link: '/settings/objects/companies#settings/advanced',
      }),
      expect.objectContaining({
        label: 'Danger zone',
        link: '/settings/objects/companies#settings/danger-zone',
      }),
      expect.objectContaining({
        label: 'Layout',
        link: '/settings/objects/companies#layout',
      }),
      expect.objectContaining({
        label: 'Record page',
        link: '/settings/objects/companies#layout/record-page',
      }),
      expect.objectContaining({
        label: 'Navigation',
        link: '/settings/objects/companies#layout/navigation',
      }),
      expect.objectContaining({
        label: 'Reset',
        link: '/settings/objects/companies#layout/reset',
      }),
    ]);
    expect(new Set(entries.map(({ id }) => id)).size).toBe(entries.length);
  });

  it('should find a section by the object name in its plural or singular form', () => {
    const entries = buildEntries();

    expect(
      searchSettingsEntries({ entries, search: 'companies relations' })[0]
        ?.link,
    ).toBe('/settings/objects/companies#fields/relations');
    expect(
      searchSettingsEntries({ entries, search: 'company relations' })[0]?.link,
    ).toBe('/settings/objects/companies#fields/relations');
  });

  it('should keep a tab entry whose label matches the object label, since the object link opens Fields', () => {
    const links = getLinks(
      buildEntries({
        objectMetadataItems: [
          {
            ...COMPANY_OBJECT,
            namePlural: 'settings',
            labelPlural: 'Settings',
          },
        ],
      }),
    );

    expect(links).toContain('/settings/objects/settings#settings');
  });

  it('should skip the Relations section when the object has no relation field', () => {
    const links = getLinks(
      buildEntries({
        objectMetadataItems: [
          {
            ...COMPANY_OBJECT,
            fields: [
              { name: 'name', isSystem: false, type: FieldMetadataType.TEXT },
            ],
          },
        ],
      }),
    );

    expect(links).not.toContain('/settings/objects/companies#fields/relations');
    expect(links).toContain('/settings/objects/companies#fields');
  });

  it('should skip the Layout tab, Related records and Validation rules for a remote object', () => {
    const links = getLinks(
      buildEntries({
        objectMetadataItems: [{ ...COMPANY_OBJECT, isRemote: true }],
      }),
    );

    expect(links).not.toContain('/settings/objects/companies#layout');
    expect(links).not.toContain(
      '/settings/objects/companies#layout/record-page',
    );
    expect(links).not.toContain(
      '/settings/objects/companies#settings/related-records',
    );
    expect(links).not.toContain(
      '/settings/objects/companies#settings/validation-rules',
    );
    expect(links).not.toContain(
      '/settings/objects/companies#settings/danger-zone',
    );
  });

  it('should skip the Layout tab for dashboards', () => {
    const links = getLinks(
      buildEntries({
        objectMetadataItems: [
          {
            ...COMPANY_OBJECT,
            namePlural: 'dashboards',
            nameSingular: 'dashboard',
          },
        ],
      }),
    );

    expect(links).not.toContain('/settings/objects/dashboards#layout');
    expect(links).toContain('/settings/objects/dashboards#settings');
  });

  it('should skip the Danger zone when the object is read-only or the data model is locked', () => {
    expect(
      getLinks(
        buildEntries({
          objectMetadataItems: [{ ...COMPANY_OBJECT, isUIEditable: false }],
        }),
      ),
    ).not.toContain('/settings/objects/companies#settings/danger-zone');

    expect(getLinks(buildEntries({ isDDLLocked: true }))).not.toContain(
      '/settings/objects/companies#settings/danger-zone',
    );
  });

  it('should skip the sections the current user cannot access', () => {
    const links = getLinks(
      buildEntries({
        hasRequiredAccess: (tabOrSection) =>
          !isDefined(tabOrSection.requiredAccess),
      }),
    );

    expect(links).not.toContain(
      '/settings/objects/companies#settings/related-records',
    );
    expect(links).toContain(
      '/settings/objects/companies#settings/validation-rules',
    );
  });
});
