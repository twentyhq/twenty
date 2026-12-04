import { type PageLayout } from '@/page-layout/types/PageLayout';

export type DraftPageLayout = Pick<
  PageLayout,
  | 'id'
  | 'name'
  | 'type'
  | 'objectMetadataId'
  | 'filters'
  | 'tabs'
  | 'defaultTabToFocusOnMobileAndSidePanelId'
  | 'isFirstTabPinned'
> & {
  dateFilterEdits?: Record<string, DraftDateFilterEdit>;
};

type DraftDateFilterEdit = {
  label: string;
  widgetBindings: Record<
    string,
    { fieldMetadataId: string; objectMetadataId: string } | null
  >;
};
