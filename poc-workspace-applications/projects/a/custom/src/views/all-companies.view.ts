import {
  defineView,
  AggregateOperations,
  ViewOpenRecordIn,
  ViewType,
  getInitialObjectViewUniversalIdentifier,
  getViewFieldUniversalIdentifier,
} from 'twenty-sdk/define';

import application from '../application-config';

export default defineView({
  universalIdentifier: getInitialObjectViewUniversalIdentifier({
    viewApplicationUniversalIdentifier: application.config.universalIdentifier,
    objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
  }),
  name: 'All Companies',
  objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
  type: ViewType.TABLE,
  icon: 'IconTable',
  position: 1,
  isCompact: false,
  openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
  shouldHideEmptyGroups: false,
  shouldDisplayGroupsAsTabs: false,
  groupLoadLimit: 8,
  fields: [
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        }),
        fieldMetadataUniversalIdentifier: 'd206d586-fd61-56e1-80a8-9993beb7be0b',
      }),
      fieldMetadataUniversalIdentifier: 'd206d586-fd61-56e1-80a8-9993beb7be0b',
      position: 4,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        }),
        fieldMetadataUniversalIdentifier: '20202020-ebeb-4beb-b9ad-6848036fb451',
      }),
      fieldMetadataUniversalIdentifier: '20202020-ebeb-4beb-b9ad-6848036fb451',
      position: 5,
      isVisible: true,
      size: 170,
      aggregateOperation: AggregateOperations.PERCENTAGE_EMPTY,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        }),
        fieldMetadataUniversalIdentifier: '20202020-95b8-4e10-9881-edb5d4765f9d',
      }),
      fieldMetadataUniversalIdentifier: '20202020-95b8-4e10-9881-edb5d4765f9d',
      position: 3,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        }),
        fieldMetadataUniversalIdentifier: '20202020-c5ce-4adc-b7b6-9c0979fc55e7',
      }),
      fieldMetadataUniversalIdentifier: '20202020-c5ce-4adc-b7b6-9c0979fc55e7',
      position: 6,
      isVisible: true,
      size: 170,
      aggregateOperation: AggregateOperations.COUNT_NOT_EMPTY,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        }),
        fieldMetadataUniversalIdentifier: '6046f5a2-f52b-5c41-95b3-134d95b2cc99',
      }),
      fieldMetadataUniversalIdentifier: '6046f5a2-f52b-5c41-95b3-134d95b2cc99',
      position: 2,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        }),
        fieldMetadataUniversalIdentifier: '20202020-4d99-4e2e-a84c-4a27837b1ece',
      }),
      fieldMetadataUniversalIdentifier: '20202020-4d99-4e2e-a84c-4a27837b1ece',
      position: 0,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
        }),
        fieldMetadataUniversalIdentifier: '20202020-0c28-43d8-8ba5-3659924d3489',
      }),
      fieldMetadataUniversalIdentifier: '20202020-0c28-43d8-8ba5-3659924d3489',
      position: 1,
      isVisible: true,
      size: 100,
      aggregateOperation: AggregateOperations.COUNT,
    },
  ],
});
