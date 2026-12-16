import { msg } from '@lingui/core/macro';

import {
  STANDARD_OBJECTS,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/metadata';
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  WidgetType,
} from 'twenty-shared/types';

import {
  TAB_PROPS,
  VERTICAL_LIST_LAYOUT_POSITIONS,
  WIDGET_PROPS,
} from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-page-layout-tabs.template';
import {
  type StandardPageLayoutConfig,
  type StandardPageLayoutTabConfig,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/page-layout-config/standard-page-layout-config.type';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';

const CALL_PAGE_TABS = {
  home: {
    universalIdentifier:
      STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs.home
        .universalIdentifier,
    ...TAB_PROPS.home,
    widgets: {
      fields: {
        universalIdentifier:
          STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs.home
            .widgets.fields.universalIdentifier,
        ...WIDGET_PROPS.fields,
      },
      participants: {
        universalIdentifier:
          STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs.home
            .widgets.participants.universalIdentifier,
        title: i18nLabel(
          msg({ message: `Participants`, context: 'pageLayoutWidget.title' }),
        ),
        type: WidgetType.FIELD,
        position: VERTICAL_LIST_LAYOUT_POSITIONS.SECOND,
        fieldUniversalIdentifier:
          STANDARD_OBJECTS.call.fields.callParticipants.universalIdentifier,
      },
      callRecordings: {
        universalIdentifier:
          STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs.home
            .widgets.callRecordings.universalIdentifier,
        title: i18nLabel(
          msg({
            message: `Call Recordings`,
            context: 'pageLayoutWidget.title',
          }),
        ),
        type: WidgetType.FIELD,
        position: VERTICAL_LIST_LAYOUT_POSITIONS.THIRD,
        fieldUniversalIdentifier:
          STANDARD_OBJECTS.call.fields.callRecordings.universalIdentifier,
      },
    },
  },
  timeline: {
    universalIdentifier:
      STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs.timeline
        .universalIdentifier,
    ...TAB_PROPS.timeline,
    widgets: {
      timeline: {
        universalIdentifier:
          STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs
            .timeline.widgets.timeline.universalIdentifier,
        ...WIDGET_PROPS.timeline,
      },
    },
  },
  summary: {
    universalIdentifier:
      STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs.summary
        .universalIdentifier,
    title: i18nLabel(
      msg({ message: 'Summary', context: 'pageLayoutTab.title' }),
    ),
    position: 30,
    icon: 'IconFileText',
    layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
    widgets: {
      summary: {
        universalIdentifier:
          STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs.summary
            .widgets.summary.universalIdentifier,
        title: i18nLabel(
          msg({ message: 'Summary', context: 'pageLayoutWidget.title' }),
        ),
        type: WidgetType.CALL_RECORDING_SUMMARY,
        position: VERTICAL_LIST_LAYOUT_POSITIONS.FIRST,
      },
    },
  },
  recording: {
    universalIdentifier:
      STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs.recording
        .universalIdentifier,
    title: i18nLabel(
      msg({ message: 'Recording', context: 'pageLayoutTab.title' }),
    ),
    position: 40,
    icon: 'IconBlockquote',
    layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
    widgets: {
      transcript: {
        universalIdentifier:
          STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage.tabs
            .recording.widgets.transcript.universalIdentifier,
        title: i18nLabel(
          msg({ message: 'Transcript', context: 'pageLayoutWidget.title' }),
        ),
        type: WidgetType.CALL_RECORDING_TRANSCRIPT,
        position: VERTICAL_LIST_LAYOUT_POSITIONS.FIRST,
      },
    },
  },
} as const satisfies Record<string, StandardPageLayoutTabConfig>;

export const STANDARD_CALL_PAGE_LAYOUT_CONFIG = {
  name: i18nLabel(
    msg({ message: `Default Call Layout`, context: 'pageLayout.name' }),
  ),
  type: PageLayoutType.RECORD_PAGE,
  objectUniversalIdentifier: STANDARD_OBJECTS.call.universalIdentifier,
  universalIdentifier:
    STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage
      .universalIdentifier,
  defaultTabUniversalIdentifier: null,
  tabs: CALL_PAGE_TABS,
} as const satisfies StandardPageLayoutConfig;
