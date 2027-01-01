import {
  type IconComponent,
  IconLego,
  IconPerspective,
  IconSettingsAutomation,
  IconTable,
} from 'twenty-ui/icon';

import { ShareableMetadataName } from '~/generated-metadata/graphql';

export const SHARED_ITEM_KIND_ICONS: Record<
  ShareableMetadataName,
  IconComponent
> = {
  [ShareableMetadataName.WORKFLOW]: IconSettingsAutomation,
  [ShareableMetadataName.AGENT]: IconLego,
  [ShareableMetadataName.VIEW]: IconTable,
  [ShareableMetadataName.PAGE_LAYOUT]: IconPerspective,
};
