import { SidePanelSubPages } from '@/side-panel/types/SidePanelSubPages';
import {
  lazyWithPreload,
  type PreloadableComponent,
} from '~/utils/lazyWithPreload';

export const SIDE_PANEL_SUB_PAGES_CONFIG = new Map<
  SidePanelSubPages,
  PreloadableComponent
>([
  [
    SidePanelSubPages.PageLayoutGraphFilter,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelChartFilterSubPage').then(
        (module) => ({ default: module.SidePanelChartFilterSubPage }),
      ),
    ),
  ],
  [
    SidePanelSubPages.PageLayoutFieldsLayout,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelFieldsLayoutSubPage').then(
        (module) => ({ default: module.SidePanelFieldsLayoutSubPage }),
      ),
    ),
  ],
  [
    SidePanelSubPages.PageLayoutRecordTableFilter,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/record-table-settings/SidePanelRecordTableFilterSubPage').then(
        (module) => ({ default: module.SidePanelRecordTableFilterSubPage }),
      ),
    ),
  ],
  [
    SidePanelSubPages.PageLayoutRecordTableSort,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/record-table-settings/SidePanelRecordTableSortSubPage').then(
        (module) => ({ default: module.SidePanelRecordTableSortSubPage }),
      ),
    ),
  ],
  [
    SidePanelSubPages.PageLayoutFieldRelationTableFields,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelFieldRelationTableFieldsSubPage').then(
        (module) => ({
          default: module.SidePanelFieldRelationTableFieldsSubPage,
        }),
      ),
    ),
  ],
  [
    SidePanelSubPages.PageLayoutWidgetVisibility,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelWidgetVisibilitySubPage').then(
        (module) => ({ default: module.SidePanelWidgetVisibilitySubPage }),
      ),
    ),
  ],
  [
    SidePanelSubPages.PageLayoutFieldVisibility,
    lazyWithPreload(() =>
      import('@/side-panel/pages/page-layout/components/SidePanelFieldVisibilitySubPage').then(
        (module) => ({ default: module.SidePanelFieldVisibilitySubPage }),
      ),
    ),
  ],
]);
