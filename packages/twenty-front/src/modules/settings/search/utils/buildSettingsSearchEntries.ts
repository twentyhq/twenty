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

    const tabs = Object.entries(pageDefinition.tabs ?? {}).map(
      ([tabId, tab]) => {
        const tabLabel = translate(tab.label);
        const sections = Object.entries(tab.sections ?? {}).map(
          ([sectionId, section]) => ({
            sectionId,
            section,
            label: translate(section.label),
          }),
        );

        return {
          tabId,
          tab,
          tabLabel,
          isTabLabelSameAsPage: isSameLabel(tabLabel, pageLabel),
          tabKeywords: [
            ...(tab.keywords ?? []),
            ...sections
              .filter(({ label }) => isSameLabel(label, tabLabel))
              .flatMap(({ section }) => section.keywords ?? []),
          ],
          distinctSections: sections.filter(
            ({ label }) => !isSameLabel(label, tabLabel),
          ),
        };
      },
    );

    const pageEntry = buildEntry({
      label: pageLabel,
      keywords: tabs
        .filter(({ isTabLabelSameAsPage }) => isTabLabelSameAsPage)
        .flatMap(({ tabKeywords }) => tabKeywords),
      breadcrumb: [],
    });

    const tabEntries = tabs.flatMap(
      ({
        tabId,
        tab,
        tabLabel,
        isTabLabelSameAsPage,
        tabKeywords,
        distinctSections,
      }) => [
        ...(isTabLabelSameAsPage
          ? []
          : [
              buildEntry({
                label: tabLabel,
                keywords: tabKeywords,
                breadcrumb: [pageLabel],
                Icon: tab.Icon,
                hash: tabId,
              }),
            ]),
        ...distinctSections.map(({ sectionId, section, label }) =>
          buildEntry({
            label,
            keywords: section.keywords,
            breadcrumb: isTabLabelSameAsPage
              ? [pageLabel]
              : [pageLabel, tabLabel],
            hash: `${tabId}/${sectionId}`,
          }),
        ),
      ],
    );

    return [pageEntry, ...tabEntries];
  });
