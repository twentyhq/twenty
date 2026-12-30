import {
  defineView,
  ViewOpenRecordIn,
  ViewType,
  getFieldUniversalIdentifier,
} from 'twenty-sdk/define';

export default defineView({
  universalIdentifier: '20df6918-072c-4dcd-97f4-aec07dfe256e',
  name: 'Deals to support',
  objectUniversalIdentifier: '1ca8a65b-431e-400d-b0ff-30bfc82146cf',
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
      universalIdentifier: '04ba2f08-47c5-4e83-98d1-f5bf8eaaf8f5',
      fieldMetadataUniversalIdentifier: '10bb3d27-ed13-404c-be79-73132ec6e1f8',
      position: 3,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: '4a345f4e-c753-4578-b221-02335f7bef6d',
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: process.env.SALES_APPLICATION_IDENTIFIER ?? '',
        objectUniversalIdentifier: '1ca8a65b-431e-400d-b0ff-30bfc82146cf',
        name: 'name',
      }),
      position: 0,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: 'bc379a91-968f-45f5-8ae1-a9c0abf2db66',
      fieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: process.env.SALES_APPLICATION_IDENTIFIER ?? '',
        objectUniversalIdentifier: '1ca8a65b-431e-400d-b0ff-30bfc82146cf',
        name: 'createdAt',
      }),
      position: 1,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: 'ee7ccefc-d3fe-4755-88a3-9f13a3b0b606',
      fieldMetadataUniversalIdentifier: 'b6702dc0-e762-4484-aedf-e81cd35b17ae',
      position: 2,
      isVisible: true,
      size: 150,
    },
  ],
});
