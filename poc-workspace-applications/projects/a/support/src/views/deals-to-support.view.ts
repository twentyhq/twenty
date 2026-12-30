import {
  defineView,
  ViewOpenRecordIn,
  ViewType,
  getFieldUniversalIdentifier,
} from 'twenty-sdk/define';

export default defineView({
  universalIdentifier: 'd3c9272a-a42c-4b90-a683-3e271c4fb273',
  name: 'Deals to support',
  objectUniversalIdentifier: '86ef29e7-9fbd-4251-883c-e19d1052c2c1',
  type: ViewType.TABLE,
  icon: 'IconLifebuoy',
  position: 0,
  isCompact: false,
  openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
  shouldHideEmptyGroups: false,
  shouldDisplayGroupsAsTabs: false,
  groupLoadLimit: 8,
  fields: [
    {
      universalIdentifier: '2e54e285-9d02-41bb-9021-5b5923f8a8dc',
      fieldMetadataUniversalIdentifier: '49d9f83a-1bd1-4310-9646-1bd21e847615',
      position: 2,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: '5a8d2773-86e8-42c6-a657-e08faa7cb7d4',
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: process.env.SALES_APPLICATION_IDENTIFIER ?? '',
        objectUniversalIdentifier: '86ef29e7-9fbd-4251-883c-e19d1052c2c1',
        name: 'createdAt',
      }),
      position: 1,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: '6fa0aeb4-6671-4567-b79b-953e098430ae',
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: process.env.SALES_APPLICATION_IDENTIFIER ?? '',
        objectUniversalIdentifier: '86ef29e7-9fbd-4251-883c-e19d1052c2c1',
        name: 'name',
      }),
      position: 0,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: '972919d9-9bb3-4cb0-9cac-5ced9e21edcb',
      fieldMetadataUniversalIdentifier: '6c0c9a42-c1bb-4d54-a6b7-46cfa7f9014b',
      position: 3,
      isVisible: true,
      size: 150,
    },
  ],
});
