import {
  STANDARD_OBJECTS,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/metadata';

type UniversalIdentifierHolder = { universalIdentifier: string };

const getUniversalIdentifiers = (
  entitiesByName: Record<string, UniversalIdentifierHolder>,
): string[] =>
  Object.values(entitiesByName).map(
    ({ universalIdentifier }) => universalIdentifier,
  );

const CALL_INDEX_VIEWS = [
  STANDARD_OBJECTS.call.views.allCalls,
  STANDARD_OBJECTS.callParticipant.views.allCallParticipants,
];

export const CALL_RECORD_PAGES = [
  {
    fieldsView: STANDARD_OBJECTS.call.views.callRecordPageFields,
    pageLayout: STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage,
  },
  {
    fieldsView:
      STANDARD_OBJECTS.callParticipant.views.callParticipantRecordPageFields,
    pageLayout:
      STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callParticipantRecordPage,
  },
];

export const CALL_VIEW_AND_RECORD_PAGE_OBJECT_UNIVERSAL_IDENTIFIERS: string[] = [
  STANDARD_OBJECTS.call.universalIdentifier,
  STANDARD_OBJECTS.callParticipant.universalIdentifier,
];

export type CallViewAndRecordPageUniversalIdentifiers = {
  view: string[];
  viewField: string[];
  viewFieldGroup: string[];
  pageLayout: string[];
  pageLayoutTab: string[];
  pageLayoutWidget: string[];
};

export const collectCallViewAndRecordPageUniversalIdentifiers =
  (): CallViewAndRecordPageUniversalIdentifiers => {
    const views = [
      ...CALL_INDEX_VIEWS,
      ...CALL_RECORD_PAGES.map(({ fieldsView }) => fieldsView),
    ];
    const pageLayoutTabs = CALL_RECORD_PAGES.flatMap(({ pageLayout }) =>
      Object.values(pageLayout.tabs),
    );

    return {
      view: views.map(({ universalIdentifier }) => universalIdentifier),
      viewField: views.flatMap(({ viewFields }) =>
        getUniversalIdentifiers(viewFields),
      ),
      viewFieldGroup: CALL_RECORD_PAGES.flatMap(({ fieldsView }) =>
        getUniversalIdentifiers(fieldsView.viewFieldGroups),
      ),
      pageLayout: CALL_RECORD_PAGES.map(
        ({ pageLayout }) => pageLayout.universalIdentifier,
      ),
      pageLayoutTab: pageLayoutTabs.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
      pageLayoutWidget: pageLayoutTabs.flatMap(({ widgets }) =>
        getUniversalIdentifiers(widgets),
      ),
    };
  };
