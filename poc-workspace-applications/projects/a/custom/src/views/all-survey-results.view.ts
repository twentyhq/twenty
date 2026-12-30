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
    objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
  }),
  name: 'All Survey results',
  objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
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
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
          name: 'name',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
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
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
          name: 'createdAt',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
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
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
          name: 'createdBy',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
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
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
          name: 'updatedBy',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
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
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
        }),
        fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
          applicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
          name: 'updatedAt',
        }),
      }),
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: 'ca93e96f-3a9e-4c09-a93b-ca1c51bf1119',
        name: 'updatedAt',
      }),
      position: 3,
      isVisible: true,
      size: 180,
    },
  ],
});
