import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { WidgetRendererContent } from '@/page-layout/widgets/components/WidgetRendererContent';
import { useFieldsWidgetGroupsForDisplay } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetGroupsForDisplay';
import { shouldDisplayFieldsWidgetGroupHeaders } from '@/page-layout/widgets/fields/utils/shouldDisplayFieldsWidgetGroupHeaders';
import { type FieldsConfiguration } from '~/generated-metadata/graphql';

type FieldsWidgetRendererProps = {
  widget: PageLayoutWidget;
  objectNameSingular: string;
};

export const FieldsWidgetRenderer = ({
  widget,
  objectNameSingular,
}: FieldsWidgetRendererProps) => {
  const fieldsConfiguration = widget.configuration as FieldsConfiguration;

  const { groups, displayMode } = useFieldsWidgetGroupsForDisplay({
    widgetId: widget.id,
    viewId: fieldsConfiguration.viewId ?? null,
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
