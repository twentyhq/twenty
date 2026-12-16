import { msg } from '@lingui/core/macro';
import {
  STANDARD_OBJECTS,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/metadata';

import { PageLayoutType } from 'twenty-shared/types';
import {
  TAB_PROPS,
  WIDGET_PROPS,
} from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-page-layout-tabs.template';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';
import {
  type StandardPageLayoutConfig,
  type StandardPageLayoutTabConfig,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/page-layout-config/standard-page-layout-config.type';

const INBOX_THREAD_PAGE_TABS = {
  chat: {
    universalIdentifier:
      STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.inboxThreadRecordPage.tabs.chat
        .universalIdentifier,
    ...TAB_PROPS.chat,
    widgets: {
      chat: {
        universalIdentifier:
          STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.inboxThreadRecordPage.tabs
            .chat.widgets.chat.universalIdentifier,
        ...WIDGET_PROPS.chat,
      },
    },
  },
} as const satisfies Record<string, StandardPageLayoutTabConfig>;

export const STANDARD_INBOX_THREAD_PAGE_LAYOUT_CONFIG = {
  name: i18nLabel(
    msg({ message: `Default Chat Layout`, context: 'pageLayout.name' }),
  ),
  type: PageLayoutType.RECORD_PAGE,
  objectUniversalIdentifier: STANDARD_OBJECTS.inboxThread.universalIdentifier,
  universalIdentifier:
    STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.inboxThreadRecordPage
      .universalIdentifier,
  defaultTabUniversalIdentifier:
    INBOX_THREAD_PAGE_TABS.chat.universalIdentifier,
  tabs: INBOX_THREAD_PAGE_TABS,
} as const satisfies StandardPageLayoutConfig;
