import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { getPageLayoutRendererInstanceIds } from '@/page-layout/utils/getPageLayoutRendererInstanceIds';
import { PageLayoutType } from '~/generated-metadata/graphql';

const main = {
  type: 'main',
  instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
} as const;
const secondPane = {
  type: 'main',
  instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
} as const;
const panel = { type: 'side-panel', instanceId: 'panel-page' } as const;

it.each([
  { surface: main, surfaceId: 'sales', tabs: 'sales-tab-list' },
  {
    surface: secondPane,
    surfaceId: 'sales-split-view-second-pane',
    tabs: 'sales-tab-list-split-view-second-pane',
  },
  {
    surface: panel,
    surfaceId: 'sales-panel-page',
    tabs: 'sales-tab-list-panel-page',
  },
])(
  'uses one dashboard draft and local grid and tab state on $surface.instanceId',
  ({ surface, surfaceId, tabs }) => {
    expect(
      getPageLayoutRendererInstanceIds({
        pageLayoutId: 'sales',
        layoutType: PageLayoutType.DASHBOARD,
        surface,
      }),
    ).toEqual({
      pageLayoutInstanceId: 'sales',
      surfaceInstanceId: surfaceId,
      tabListInstanceId: tabs,
    });
  },
);

it.each([
  {
    surface: secondPane,
    draft: 'company',
    tabs: 'company-tab-list-acme-split-view-second-pane',
  },
  {
    surface: panel,
    draft: 'company-panel-page',
    tabs: 'company-tab-list-acme-panel-page',
  },
])(
  'resolves record customization and record-specific tabs on $surface.instanceId',
  ({ surface, draft, tabs }) => {
    expect(
      getPageLayoutRendererInstanceIds({
        pageLayoutId: 'company',
        layoutType: PageLayoutType.RECORD_PAGE,
        targetRecordIdentifier: {
          id: 'acme',
          targetObjectNameSingular: 'company',
        },
        surface,
      }),
    ).toMatchObject({
      pageLayoutInstanceId: draft,
      tabListInstanceId: tabs,
    });
  },
);
