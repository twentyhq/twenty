import {
  defineView,
  ViewOpenRecordIn,
  ViewType,
  getInitialObjectViewUniversalIdentifier,
  getViewFieldUniversalIdentifier,
} from 'twenty-sdk/define';

import application from '../application-config';

export default defineView({
  universalIdentifier: getInitialObjectViewUniversalIdentifier({
    viewApplicationUniversalIdentifier: application.config.universalIdentifier,
    objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
  }),
  name: 'All Tasks',
  objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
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
          objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
        }),
        fieldMetadataUniversalIdentifier: 'cc971806-18b5-5f1c-93f8-bedd466adf3e',
      }),
      fieldMetadataUniversalIdentifier: 'cc971806-18b5-5f1c-93f8-bedd466adf3e',
      position: 4,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
        }),
        fieldMetadataUniversalIdentifier: '20202020-70bc-48f9-89c5-6aa730b151e0',
      }),
      fieldMetadataUniversalIdentifier: '20202020-70bc-48f9-89c5-6aa730b151e0',
      position: 2,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
        }),
        fieldMetadataUniversalIdentifier: '7e67613f-da6c-5051-8247-fd98d39348e1',
      }),
      fieldMetadataUniversalIdentifier: '7e67613f-da6c-5051-8247-fd98d39348e1',
      position: 8,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
        }),
        fieldMetadataUniversalIdentifier: '20202020-065a-4f42-a906-e20422c1753f',
      }),
      fieldMetadataUniversalIdentifier: '20202020-065a-4f42-a906-e20422c1753f',
      position: 6,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
        }),
        fieldMetadataUniversalIdentifier: '20202020-fd99-40da-951b-4cb9a352fce3',
      }),
      fieldMetadataUniversalIdentifier: '20202020-fd99-40da-951b-4cb9a352fce3',
      position: 5,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
        }),
        fieldMetadataUniversalIdentifier: '20202020-4aa0-4ae8-898d-7df0afd47ab1',
      }),
      fieldMetadataUniversalIdentifier: '20202020-4aa0-4ae8-898d-7df0afd47ab1',
      position: 7,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
        }),
        fieldMetadataUniversalIdentifier: '20202020-de9c-4d0e-a452-713d4a3e5fc7',
      }),
      fieldMetadataUniversalIdentifier: '20202020-de9c-4d0e-a452-713d4a3e5fc7',
      position: 3,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-1ba1-48ba-bc83-ef7e5990ed10',
        }),
        fieldMetadataUniversalIdentifier: '20202020-b386-4cb7-aa5a-08d4a4d92680',
      }),
      fieldMetadataUniversalIdentifier: '20202020-b386-4cb7-aa5a-08d4a4d92680',
      position: 0,
      isVisible: true,
      size: 210,
    },
  ],
});
