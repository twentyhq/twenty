import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { WidgetRendererContent } from '@/page-layout/widgets/components/WidgetRendererContent';
import { FieldsWidgetRenderer } from '@/page-layout/widgets/fields/components/FieldsWidgetRenderer';
import { isWidgetConfigurationOfType } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfType';
import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { isDefined } from 'twenty-shared/utils';

type WidgetRendererProps = {
  widget: PageLayoutWidget;
};

export const WidgetRenderer = ({ widget }: WidgetRendererProps) => {
  const { targetRecordIdentifier } = useLayoutRenderingContext();

  if (
    isWidgetConfigurationOfType(widget.configuration, 'FieldsConfiguration') &&
    isDefined(targetRecordIdentifier)
  ) {
    return (
      <FieldsWidgetRenderer
        widget={widget}
        viewId={widget.configuration.viewId ?? null}
        objectNameSingular={targetRecordIdentifier.targetObjectNameSingular}
      />
    );
  }

  return <WidgetRendererContent widget={widget} />;
};
