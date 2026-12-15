import { type FieldsWidgetDisplayMode } from '@/page-layout/widgets/fields/types/FieldsWidgetDisplayMode';
import { type FieldsWidgetGroup } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';

type ShouldDisplayFieldsWidgetGroupHeadersParams = {
  groups: FieldsWidgetGroup[];
  displayMode: FieldsWidgetDisplayMode;
};

export const shouldDisplayFieldsWidgetGroupHeaders = ({
  groups,
  displayMode,
}: ShouldDisplayFieldsWidgetGroupHeadersParams): boolean =>
  displayMode === 'grouped' && groups.length > 1;
