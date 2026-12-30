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
    objectUniversalIdentifier: '20202020-3840-4b6d-9425-0c5188b05ca8',
  }),
  name: 'All Dashboards',
  objectUniversalIdentifier: '20202020-3840-4b6d-9425-0c5188b05ca8',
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
          objectUniversalIdentifier: '20202020-3840-4b6d-9425-0c5188b05ca8',
        }),
        fieldMetadataUniversalIdentifier: '20202020-20ee-4091-95dc-44b57eda3a89',
      }),
      fieldMetadataUniversalIdentifier: '20202020-20ee-4091-95dc-44b57eda3a89',
      position: 0,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-3840-4b6d-9425-0c5188b05ca8',
        }),
        fieldMetadataUniversalIdentifier: 'b99e4d99-8da2-5695-ad10-1d694b81459d',
      }),
      fieldMetadataUniversalIdentifier: 'b99e4d99-8da2-5695-ad10-1d694b81459d',
      position: 3,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-3840-4b6d-9425-0c5188b05ca8',
        }),
        fieldMetadataUniversalIdentifier: '78bc7f2f-9060-571d-a690-de20ac22622b',
      }),
      fieldMetadataUniversalIdentifier: '78bc7f2f-9060-571d-a690-de20ac22622b',
      position: 2,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: getViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        viewUniversalIdentifier: getInitialObjectViewUniversalIdentifier({
          viewApplicationUniversalIdentifier: application.config.universalIdentifier,
          objectUniversalIdentifier: '20202020-3840-4b6d-9425-0c5188b05ca8',
        }),
        fieldMetadataUniversalIdentifier: '4eff9439-378b-5d76-8125-02f3b853de39',
      }),
      fieldMetadataUniversalIdentifier: '4eff9439-378b-5d76-8125-02f3b853de39',
      position: 1,
      isVisible: true,
      size: 150,
    },
  ],
});
