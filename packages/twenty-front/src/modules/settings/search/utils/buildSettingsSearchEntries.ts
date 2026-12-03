import { type MessageDescriptor } from '@lingui/core';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

type BuildSettingsSearchEntriesArgs = {
  pageDefinitions: SettingsPageDefinition[];
  translate: (message: MessageDescriptor) => string;
};

const isSameLabel = (label: string, otherLabel: string) =>
  normalizeSearchText(label) === normalizeSearchText(otherLabel);

export const buildSettingsSearchEntries = ({
  pageDefinitions,
  translate,
}: BuildSettingsSearchEntriesArgs): SettingsSearchEntry[] =>
  pageDefinitions.flatMap((pageDefinition) => {
    const pageLabel = translate(pageDefinition.label);

    const buildEntry = ({
      label,
      keywords = [],
      breadcrumb,
      Icon = pageDefinition.Icon,
      hash,
    }: Pick<SettingsSearchEntry, 'label' | 'breadcrumb'> & {
      keywords?: readonly MessageDescriptor[];
      Icon?: SettingsSearchEntry['Icon'];
      hash?: string;
    }): SettingsSearchEntry => ({
      id: isDefined(hash)
        ? `${pageDefinition.path}#${hash}`
        : pageDefinition.path,
      label,
      keywords: keywords.map(translate),
      breadcrumb,
      Icon,
      link: getSettingsPath(pageDefinition.path, undefined, undefined, hash),
    });

    const tabEntries = Object.entries(pageDefinition.tabs ?? {}).flatMap(
      ([tabId, tab]) => {
        const tabLabel = translate(tab.label);
        const sections = Object.entries(tab.sections ?? {}).map(
          ([sectionId, section]) => ({
            sectionId,
            section,
            label: translate(section.label),
          }),
        );
        const sectionsRepeatingTabLabel = sections.filter(({ label }) =>
          isSameLabel(label, tabLabel),
        );
        const isTabLabelSameAsPage = isSameLabel(tabLabel, pageLabel);

        return [
          ...(isTabLabelSameAsPage
            ? []
            : [
                buildEntry({
                  label: tabLabel,
                  keywords: sectionsRepeatingTabLabel.flatMap(
                    ({ section }) => section.keywords ?? [],
                  ),
                  breadcrumb: [pageLabel],
                  Icon: tab.Icon,
                  hash: tabId,
                }),
              ]),
          ...sections
            .filter(({ label }) => !isSameLabel(label, tabLabel))
            .map(({ sectionId, section, label }) =>
              buildEntry({
                label,
                keywords: section.keywords,
                breadcrumb: isTabLabelSameAsPage
                  ? [pageLabel]
                  : [pageLabel, tabLabel],
                hash: `${tabId}/${sectionId}`,
              }),
            ),
        ];
      },
    );

    return [buildEntry({ label: pageLabel, breadcrumb: [] }), ...tabEntries];
  });
