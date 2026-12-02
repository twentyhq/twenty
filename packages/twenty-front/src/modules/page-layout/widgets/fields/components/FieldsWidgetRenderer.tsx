import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { WidgetRendererContent } from '@/page-layout/widgets/components/WidgetRendererContent';
import { useFieldsWidgetGroupsForDisplay } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetGroupsForDisplay';
import { shouldDisplayFieldsWidgetGroupHeaders } from '@/page-layout/widgets/fields/utils/shouldDisplayFieldsWidgetGroupHeaders';

type FieldsWidgetRendererProps = {
  widget: PageLayoutWidget;
  viewId: string | null;
  objectNameSingular: string;
};

export const FieldsWidgetRenderer = ({
  widget,
  viewId,
  objectNameSingular,
}: FieldsWidgetRendererProps) => {
  const { groups, displayMode } = useFieldsWidgetGroupsForDisplay({
    widgetId: widget.id,
    viewId,
    objectNameSingular,
  });

  return (
    <WidgetRendererContent
      widget={widget}
      hasSectionedContent={shouldDisplayFieldsWidgetGroupHeaders({
        groups,
        displayMode,
      })}
    />
  );
};
