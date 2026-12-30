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
  universalIdentifier: '1b86273c-caed-41b7-b15b-f874f80a3811',
  name: 'Done',
  objectUniversalIdentifier: 'fab0fff8-0c90-4116-9bb0-7dbc07392633',
  type: ViewType.LIST,
  icon: 'IconCircleCheck',
  position: 3,
  isCompact: false,
  openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
  shouldHideEmptyGroups: false,
  shouldDisplayGroupsAsTabs: false,
  groupLoadLimit: 8,
  presetFilter: 'INBOX_CHANNEL_DONE',
  listPinnedFieldMetadataUniversalIdentifier: 'b3847509-8e98-4038-88de-dd891767d6fc',
  fields: [
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: '1b86273c-caed-41b7-b15b-f874f80a3811',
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
        viewUniversalIdentifier: '1b86273c-caed-41b7-b15b-f874f80a3811',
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
        viewUniversalIdentifier: '1b86273c-caed-41b7-b15b-f874f80a3811',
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
        viewUniversalIdentifier: '1b86273c-caed-41b7-b15b-f874f80a3811',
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
        viewUniversalIdentifier: '1b86273c-caed-41b7-b15b-f874f80a3811',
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
        viewUniversalIdentifier: '1b86273c-caed-41b7-b15b-f874f80a3811',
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
      universalIdentifier: 'cc55c825-a681-49c4-a4e9-7c921df29b3d',
      fieldMetadataUniversalIdentifier: '5a3f55ff-a486-4a69-a673-7873deb306bd',
      operand: ViewFilterOperand.IS,
      value: '["01a2c688-60bf-7423-a151-45bef67962e8"]',
    },
  ],
  sorts: [
    {
      universalIdentifier: 'c7d72382-6a23-4099-a4c8-9fb95a6fdaa0',
      fieldMetadataUniversalIdentifier: 'b3847509-8e98-4038-88de-dd891767d6fc',
      direction: ViewSortDirection.DESC,
    },
  ],
});
