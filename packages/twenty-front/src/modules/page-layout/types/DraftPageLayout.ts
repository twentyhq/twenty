import { type PageLayout } from '@/page-layout/types/PageLayout';
import { type PageLayoutFilterDefaultValueInput } from '~/generated-metadata/graphql';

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
  dateFilterEdits?: Record<string, DraftPageLayoutDateFilterEdit>;
};

export type DraftPageLayoutDateFilterEdit = {
  isDeleted?: boolean;
  label?: string;
  defaultValue?: PageLayoutFilterDefaultValueInput | null;
  widgetBindings?: Record<
    string,
    { fieldMetadataId: string; objectMetadataId: string } | null
  >;
};
