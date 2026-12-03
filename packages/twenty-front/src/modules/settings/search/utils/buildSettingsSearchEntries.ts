import { type MessageDescriptor } from '@lingui/core';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';

type BuildSettingsSearchEntriesArgs = {
  pageDefinitions: SettingsPageDefinition[];
  translate: (message: MessageDescriptor) => string;
};

const isSameLabel = (label: string, otherLabel: string) =>
  normalizeSearchText(label) === normalizeSearchText(otherLabel);

const getHash = ({
  tabId,
  sectionId,
}: {
  tabId?: string;
  sectionId?: string;
}) => (isDefined(sectionId) ? `${tabId ?? ''}/${sectionId}` : tabId);

export const buildSettingsSearchEntries = ({
  pageDefinitions,
  translate,
}: BuildSettingsSearchEntriesArgs): SettingsSearchEntry[] =>
  pageDefinitions.flatMap((pageDefinition) => {
    const pageLabel = translate(pageDefinition.label);

    const buildEntry = ({
      kind,
      label,
      keywords = [],
      breadcrumb,
      Icon = pageDefinition.Icon,
      tabId,
      sectionId,
    }: Pick<SettingsSearchEntry, 'kind' | 'label' | 'breadcrumb'> & {
      Icon?: SettingsSearchEntry['Icon'];
      keywords?: readonly MessageDescriptor[];
      tabId?: string;
      sectionId?: string;
    }): SettingsSearchEntry => {
      const hash = getHash({ tabId, sectionId });

      return {
        id: isDefined(hash)
          ? `${pageDefinition.path}#${hash}`
          : pageDefinition.path,
        kind,
        label,
        keywords: keywords.map(translate),
        breadcrumb,
        Icon,
        link: getSettingsPath(pageDefinition.path, undefined, undefined, hash),
      };
    };

    const buildSectionEntries = ({
      sections = {},
      parentLabel,
      breadcrumb,
      tabId,
    }: {
      sections?: Record<string, SettingsSectionDefinition>;
      parentLabel: string;
      breadcrumb: string[];
      tabId?: string;
    }) =>
      Object.entries(sections).flatMap(([sectionId, section]) => {
        const label = translate(section.label);

        return isSameLabel(label, parentLabel)
          ? []
          : [
              buildEntry({
                kind: 'section',
                label,
                keywords: section.keywords,
                breadcrumb,
                tabId,
                sectionId,
              }),
            ];
      });

    const tabEntries = Object.entries(pageDefinition.tabs ?? {}).flatMap(
      ([tabId, tab]) => {
        const tabLabel = translate(tab.label);
        const isTabLabelSameAsPage = isSameLabel(tabLabel, pageLabel);

        return [
          ...(isTabLabelSameAsPage
            ? []
            : [
                buildEntry({
                  kind: 'tab',
                  label: tabLabel,
                  breadcrumb: [pageLabel],
                  Icon: tab.Icon,
                  tabId,
                }),
              ]),
          ...buildSectionEntries({
            sections: tab.sections,
            parentLabel: tabLabel,
            breadcrumb: isTabLabelSameAsPage
              ? [pageLabel]
              : [pageLabel, tabLabel],
            tabId,
          }),
        ];
      },
    );

    return [
      buildEntry({ kind: 'page', label: pageLabel, breadcrumb: [] }),
      ...tabEntries,
      ...buildSectionEntries({
        sections: pageDefinition.sections,
        parentLabel: pageLabel,
        breadcrumb: [pageLabel],
      }),
    ];
  });
