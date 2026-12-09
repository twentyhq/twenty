import { type MessageDescriptor } from '@lingui/core';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

type BuildSettingsPageSearchEntriesArgs = {
  id: string;
  label: string;
  keywords?: string[];
  breadcrumb: string[];
  Icon: IconComponent;
  tabs?: Record<string, SettingsTabDefinition>;
  getLink: (hash?: string) => string;
  translate: (message: MessageDescriptor) => string;
};

const isSameLabel = ({
  label,
  otherLabel,
}: {
  label: string;
  otherLabel: string;
}) => normalizeSearchText(label) === normalizeSearchText(otherLabel);

export const buildSettingsPageSearchEntries = ({
  id,
  label: pageLabel,
  keywords: pageKeywords = [],
  breadcrumb,
  Icon: pageIcon,
  tabs: tabDefinitions = {},
  getLink,
  translate,
}: BuildSettingsPageSearchEntriesArgs): SettingsSearchEntry[] => {
  const buildEntry = ({
    label,
    keywords = [],
    breadcrumb: entryBreadcrumb,
    Icon = pageIcon,
    hash,
  }: Pick<SettingsSearchEntry, 'label' | 'breadcrumb'> & {
    keywords?: string[];
    Icon?: SettingsSearchEntry['Icon'];
    hash?: string;
  }): SettingsSearchEntry => ({
    id: isDefined(hash) ? `${id}#${hash}` : id,
    label,
    keywords,
    breadcrumb: entryBreadcrumb,
    breadcrumbKeywords: isDefined(hash) ? pageKeywords : [],
    Icon,
    link: getLink(hash),
  });

  const tabs = Object.entries(tabDefinitions).map(([tabId, tab], tabIndex) => {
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
      isTabMergedIntoPage:
        tabIndex === 0 &&
        isSameLabel({ label: tabLabel, otherLabel: pageLabel }),
      tabKeywords: [
        ...(tab.keywords ?? []),
        ...sections
          .filter(({ label }) => isSameLabel({ label, otherLabel: tabLabel }))
          .flatMap(({ section }) => section.keywords ?? []),
      ],
      distinctSections: sections.filter(
        ({ label }) => !isSameLabel({ label, otherLabel: tabLabel }),
      ),
    };
  });

  const pageEntry = buildEntry({
    label: pageLabel,
    keywords: [
      ...pageKeywords,
      ...tabs
        .filter(({ isTabMergedIntoPage }) => isTabMergedIntoPage)
        .flatMap(({ tabKeywords }) => tabKeywords.map(translate)),
    ],
    breadcrumb,
  });

  const tabEntries = tabs.flatMap(
    ({
      tabId,
      tab,
      tabLabel,
      isTabMergedIntoPage,
      tabKeywords,
      distinctSections,
    }) => [
      ...(isTabMergedIntoPage
        ? []
        : [
            buildEntry({
              label: tabLabel,
              keywords: tabKeywords.map(translate),
              breadcrumb: [...breadcrumb, pageLabel],
              Icon: tab.Icon,
              hash: tabId,
            }),
          ]),
      ...distinctSections.map(({ sectionId, section, label }) =>
        buildEntry({
          label,
          keywords: (section.keywords ?? []).map(translate),
          breadcrumb: isTabMergedIntoPage
            ? [...breadcrumb, pageLabel]
            : [...breadcrumb, pageLabel, tabLabel],
          hash: `${tabId}/${sectionId}`,
        }),
      ),
    ],
  );

  return [pageEntry, ...tabEntries];
};
