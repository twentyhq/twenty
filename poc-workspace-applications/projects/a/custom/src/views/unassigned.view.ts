import {
  defineView,
  ViewFilterOperand,
  ViewOpenRecordIn,
  ViewSortDirection,
  ViewType,
  getViewFieldUniversalIdentifier,
} from 'twenty-sdk/define';

import application from '../application-config';

export default defineView({
  universalIdentifier: 'e4bc3fd4-8f25-4dc3-882b-9251e2fc4b77',
  name: 'Unassigned',
  objectUniversalIdentifier: 'fab0fff8-0c90-4116-9bb0-7dbc07392633',
  type: ViewType.LIST,
  icon: 'IconUserOff',
  position: 1.75,
  isCompact: false,
  openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
  shouldHideEmptyGroups: false,
  shouldDisplayGroupsAsTabs: false,
  groupLoadLimit: 8,
  presetFilter: 'INBOX_CHANNEL_OPEN',
  listPinnedFieldMetadataUniversalIdentifier: 'b3847509-8e98-4038-88de-dd891767d6fc',
  fields: [
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: 'e4bc3fd4-8f25-4dc3-882b-9251e2fc4b77',
        fieldMetadataUniversalIdentifier: '5a3f55ff-a486-4a69-a673-7873deb306bd',
      }),
      fieldMetadataUniversalIdentifier: '5a3f55ff-a486-4a69-a673-7873deb306bd',
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: 'e4bc3fd4-8f25-4dc3-882b-9251e2fc4b77',
        fieldMetadataUniversalIdentifier: 'e77858ef-4b01-4a32-b921-8b88b1fd3020',
      }),
      fieldMetadataUniversalIdentifier: 'e77858ef-4b01-4a32-b921-8b88b1fd3020',
      position: 4,
      isVisible: false,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: 'e4bc3fd4-8f25-4dc3-882b-9251e2fc4b77',
        fieldMetadataUniversalIdentifier: '1c16eaef-172b-4778-b14b-f302bc6021e4',
      }),
      fieldMetadataUniversalIdentifier: '1c16eaef-172b-4778-b14b-f302bc6021e4',
      position: 3,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: 'e4bc3fd4-8f25-4dc3-882b-9251e2fc4b77',
        fieldMetadataUniversalIdentifier: 'a8019021-2b81-5991-bf86-b1eab8e55500',
      }),
      fieldMetadataUniversalIdentifier: 'a8019021-2b81-5991-bf86-b1eab8e55500',
      position: 5,
      isVisible: false,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: 'e4bc3fd4-8f25-4dc3-882b-9251e2fc4b77',
        fieldMetadataUniversalIdentifier: '5c3611a7-7324-472e-9b43-4c7779e5e7cf',
      }),
      fieldMetadataUniversalIdentifier: '5c3611a7-7324-472e-9b43-4c7779e5e7cf',
      position: 2,
      isVisible: false,
      size: 180,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: 'e4bc3fd4-8f25-4dc3-882b-9251e2fc4b77',
        fieldMetadataUniversalIdentifier: '9283c05e-127c-46ec-82e9-6424a7c0a2f1',
      }),
      fieldMetadataUniversalIdentifier: '9283c05e-127c-46ec-82e9-6424a7c0a2f1',
      position: 0,
      isVisible: true,
      size: 180,
    },
  ],
  filters: [
    {
      universalIdentifier: '4c96b8d8-1b87-4be3-8bf8-c840eed2cf75',
      fieldMetadataUniversalIdentifier: 'e77858ef-4b01-4a32-b921-8b88b1fd3020',
      operand: ViewFilterOperand.IS_EMPTY,
      value: '',
    },
    {
      universalIdentifier: 'b8e20ca2-dd0f-49f1-83ba-e5f49ae14f3c',
      fieldMetadataUniversalIdentifier: '5a3f55ff-a486-4a69-a673-7873deb306bd',
      operand: ViewFilterOperand.IS,
      value: '["01a2c688-60bf-7423-a151-45bef67962e8"]',
    },
  ],
  sorts: [
    {
      universalIdentifier: 'fe721cfe-d189-4042-a803-9cabd6545061',
      fieldMetadataUniversalIdentifier: 'b3847509-8e98-4038-88de-dd891767d6fc',
      direction: ViewSortDirection.DESC,
    },
  ],
});
