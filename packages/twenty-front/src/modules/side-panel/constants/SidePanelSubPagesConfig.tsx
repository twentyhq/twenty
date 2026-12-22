import { SidePanelChartFilterSubPage } from '@/side-panel/pages/page-layout/components/SidePanelChartFilterSubPage';
import { SidePanelFieldVisibilitySubPage } from '@/side-panel/pages/page-layout/components/SidePanelFieldVisibilitySubPage';
import { SidePanelFieldRelationTableFieldsSubPage } from '@/side-panel/pages/page-layout/components/SidePanelFieldRelationTableFieldsSubPage';
import { SidePanelFieldsLayoutSubPage } from '@/side-panel/pages/page-layout/components/SidePanelFieldsLayoutSubPage';
import { SidePanelWidgetVisibilitySubPage } from '@/side-panel/pages/page-layout/components/SidePanelWidgetVisibilitySubPage';
import { SidePanelRecordTableFilterSubPage } from '@/side-panel/pages/page-layout/components/record-table-settings/SidePanelRecordTableFilterSubPage';
import { SidePanelRecordTableSortSubPage } from '@/side-panel/pages/page-layout/components/record-table-settings/SidePanelRecordTableSortSubPage';
import { SidePanelViewSettingsFieldsSubPage } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsFieldsSubPage';
import { SidePanelViewSettingsHiddenFieldsSubPage } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsHiddenFieldsSubPage';
import { SidePanelSubPages } from '@/side-panel/types/SidePanelSubPages';
import React from 'react';

export const SIDE_PANEL_SUB_PAGES_CONFIG = new Map<
  SidePanelSubPages,
  React.ReactNode
>([
  [SidePanelSubPages.PageLayoutGraphFilter, <SidePanelChartFilterSubPage />],
  [SidePanelSubPages.PageLayoutFieldsLayout, <SidePanelFieldsLayoutSubPage />],
  [
    SidePanelSubPages.PageLayoutRecordTableFilter,
    <SidePanelRecordTableFilterSubPage />,
  ],
  [
    SidePanelSubPages.PageLayoutRecordTableSort,
    <SidePanelRecordTableSortSubPage />,
  ],
  [
    SidePanelSubPages.PageLayoutFieldRelationTableFields,
    <SidePanelFieldRelationTableFieldsSubPage />,
  ],
  [
    SidePanelSubPages.PageLayoutWidgetVisibility,
    <SidePanelWidgetVisibilitySubPage />,
  ],
  [
    SidePanelSubPages.PageLayoutFieldVisibility,
    <SidePanelFieldVisibilitySubPage />,
  ],
  [
    SidePanelSubPages.ViewSettingsFields,
    <SidePanelViewSettingsFieldsSubPage />,
  ],
  [
    SidePanelSubPages.ViewSettingsHiddenFields,
    <SidePanelViewSettingsHiddenFieldsSubPage />,
  ],
]);
