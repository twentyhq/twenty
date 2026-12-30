import {
  defineView,
  ViewOpenRecordIn,
  ViewType,
  getFieldUniversalIdentifier,
  getInitialObjectViewUniversalIdentifier,
  getViewFieldUniversalIdentifier,
} from 'twenty-sdk/define';

import application from '../application-config';

export default defineView({
  universalIdentifier: getInitialObjectViewUniversalIdentifier({
    viewApplicationUniversalIdentifier: application.config.universalIdentifier,
    objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
  }),
  name: 'All Pet Care Agreements',
  objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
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
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
          name: 'updatedAt',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        name: 'updatedAt',
      }),
      position: 3,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
          name: 'createdBy',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        name: 'createdBy',
      }),
      position: 2,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
          name: 'updatedBy',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        name: 'updatedBy',
      }),
      position: 4,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
          name: 'createdAt',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        name: 'createdAt',
      }),
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
          name: 'id',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
        name: 'id',
      }),
      position: 0,
      isVisible: true,
      size: 180,
    },
  ],
});
