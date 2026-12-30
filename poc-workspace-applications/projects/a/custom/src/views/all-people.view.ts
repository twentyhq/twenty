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
    objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
  }),
  name: 'All People',
  objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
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
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        }),
        fieldMetadataUniversalIdentifier: '20202020-3c51-43fa-8b6e-af39e29368ab',
      }),
      fieldMetadataUniversalIdentifier: '20202020-3c51-43fa-8b6e-af39e29368ab',
      position: 1,
      isVisible: true,
      size: 150,
      aggregateOperation: AggregateOperations.COUNT_UNIQUE_VALUES,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        }),
        fieldMetadataUniversalIdentifier: '11e31107-be74-53e5-ba99-e536c6b73ee6',
      }),
      fieldMetadataUniversalIdentifier: '11e31107-be74-53e5-ba99-e536c6b73ee6',
      position: 5,
      isVisible: true,
      size: 150,
      aggregateOperation: AggregateOperations.MIN,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        }),
        fieldMetadataUniversalIdentifier: '20202020-0638-448e-8825-439134618022',
      }),
      fieldMetadataUniversalIdentifier: '20202020-0638-448e-8825-439134618022',
      position: 4,
      isVisible: true,
      size: 150,
      aggregateOperation: AggregateOperations.PERCENTAGE_EMPTY,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        }),
        fieldMetadataUniversalIdentifier: '20202020-b0d0-415a-bef9-640a26dacd9b',
      }),
      fieldMetadataUniversalIdentifier: '20202020-b0d0-415a-bef9-640a26dacd9b',
      position: 6,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        }),
        fieldMetadataUniversalIdentifier: '20202020-f1af-48f7-893b-2007a73dd508',
      }),
      fieldMetadataUniversalIdentifier: '20202020-f1af-48f7-893b-2007a73dd508',
      position: 7,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        }),
        fieldMetadataUniversalIdentifier: '20202020-e2f3-448e-b34c-2d625f0025fd',
      }),
      fieldMetadataUniversalIdentifier: '20202020-e2f3-448e-b34c-2d625f0025fd',
      position: 3,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        }),
        fieldMetadataUniversalIdentifier: '91b4c732-ea34-5593-b217-34d2120da23e',
      }),
      fieldMetadataUniversalIdentifier: '91b4c732-ea34-5593-b217-34d2120da23e',
      position: 2,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
        }),
        fieldMetadataUniversalIdentifier: '20202020-3875-44d5-8c33-a6239011cab8',
      }),
      fieldMetadataUniversalIdentifier: '20202020-3875-44d5-8c33-a6239011cab8',
      position: 0,
      isVisible: true,
      size: 210,
    },
  ],
});
