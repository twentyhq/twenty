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
    objectUniversalIdentifier: '20202020-0b00-45cd-b6f6-6cd806fc6804',
  }),
  name: 'All Notes',
  objectUniversalIdentifier: '20202020-0b00-45cd-b6f6-6cd806fc6804',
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
          objectUniversalIdentifier: '20202020-0b00-45cd-b6f6-6cd806fc6804',
        }),
        fieldMetadataUniversalIdentifier: 'bd6e9fe4-133e-591c-bc96-ffee85cf44b9',
      }),
      fieldMetadataUniversalIdentifier: 'bd6e9fe4-133e-591c-bc96-ffee85cf44b9',
      position: 3,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-0b00-45cd-b6f6-6cd806fc6804',
        }),
        fieldMetadataUniversalIdentifier: '20202020-faeb-4c76-8ba6-ccbb0b4a965f',
      }),
      fieldMetadataUniversalIdentifier: '20202020-faeb-4c76-8ba6-ccbb0b4a965f',
      position: 0,
      isVisible: true,
      size: 210,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-0b00-45cd-b6f6-6cd806fc6804',
        }),
        fieldMetadataUniversalIdentifier: '20202020-a7bb-4d94-be51-8f25181502c8',
      }),
      fieldMetadataUniversalIdentifier: '20202020-a7bb-4d94-be51-8f25181502c8',
      position: 2,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-0b00-45cd-b6f6-6cd806fc6804',
        }),
        fieldMetadataUniversalIdentifier: '3cd4e20a-867a-5006-8e83-d889fa0044d2',
      }),
      fieldMetadataUniversalIdentifier: '3cd4e20a-867a-5006-8e83-d889fa0044d2',
      position: 4,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-0b00-45cd-b6f6-6cd806fc6804',
        }),
        fieldMetadataUniversalIdentifier: '20202020-1f25-43fe-8b00-af212fdde823',
      }),
      fieldMetadataUniversalIdentifier: '20202020-1f25-43fe-8b00-af212fdde823',
      position: 1,
      isVisible: true,
      size: 150,
    },
  ],
});
