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
    objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
  }),
  name: 'All Rockets',
  objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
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
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
          name: 'name',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
        name: 'name',
      }),
      position: 0,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
          name: 'updatedAt',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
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
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
          name: 'createdBy',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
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
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
          name: 'createdAt',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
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
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
          name: 'updatedBy',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '12570131-7c35-45d0-925e-79e79f2a6190',
        name: 'updatedBy',
      }),
      position: 4,
      isVisible: true,
      size: 180,
    },
  ],
});
