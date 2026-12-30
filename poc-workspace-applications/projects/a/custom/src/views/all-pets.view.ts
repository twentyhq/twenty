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
    objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
  }),
  name: 'All Pets',
  objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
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
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
          name: 'createdBy',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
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
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
          name: 'name',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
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
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
          name: 'updatedAt',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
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
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
          name: 'updatedBy',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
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
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
          name: 'createdAt',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '2e37758e-f008-4ca6-8c57-6112383392b4',
        name: 'createdAt',
      }),
      position: 1,
      isVisible: true,
      size: 180,
    },
  ],
});
