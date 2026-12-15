import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type PageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-tool-output.type';

type WidgetData = Record<string, unknown> | null;

// Unsaved charts (inline `widget` input) return only their data
export type GetWidgetDataToolResult =
  | { data: WidgetData }
  | {
      widget: PageLayoutWidgetToolOutput & {
        pageLayoutId: string;
        pageLayoutTabId: string;
        isUIEditable: boolean | null;
      };
      view: Pick<
        FlatView,
        | 'id'
        | 'name'
        | 'type'
        | 'objectMetadataId'
        | 'mainGroupByFieldMetadataId'
        | 'shouldHideEmptyGroups'
        | 'kanbanColumnWidth'
        | 'kanbanAggregateOperation'
        | 'kanbanAggregateOperationFieldMetadataId'
        | 'calendarFieldMetadataId'
        | 'calendarEndFieldMetadataId'
        | 'calendarLayout'
        | 'listPinnedFieldMetadataId'
      > | null;
      data: WidgetData;
    };
