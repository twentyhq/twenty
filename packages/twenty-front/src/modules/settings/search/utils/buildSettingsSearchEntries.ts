import { type MessageDescriptor } from '@lingui/core';
import { getSettingsPath } from 'twenty-shared/utils';

import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { buildSettingsPageSearchEntries } from '@/settings/search/utils/buildSettingsPageSearchEntries';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

type BuildSettingsSearchEntriesArgs = {
  pageDefinitions: SettingsPageDefinition[];
  translate: (message: MessageDescriptor) => string;
};

export const buildSettingsSearchEntries = ({
  pageDefinitions,
  translate,
}: BuildSettingsSearchEntriesArgs): SettingsSearchEntry[] =>
  pageDefinitions.flatMap((pageDefinition) =>
    buildSettingsPageSearchEntries({
      id: pageDefinition.path,
      label: translate(pageDefinition.label),
      breadcrumb: [],
      Icon: pageDefinition.Icon,
      tabs: pageDefinition.tabs,
      getLink: (hash) =>
        getSettingsPath(pageDefinition.path, undefined, undefined, hash),
      translate,
    }),
  );
