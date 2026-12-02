import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { WidgetRendererContent } from '@/page-layout/widgets/components/WidgetRendererContent';
import { FieldsWidgetRenderer } from '@/page-layout/widgets/fields/components/FieldsWidgetRenderer';
import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { isDefined } from 'twenty-shared/utils';
import { WidgetType } from '~/generated-metadata/graphql';

type WidgetRendererProps = {
  widget: PageLayoutWidget;
};

export const WidgetRenderer = ({ widget }: WidgetRendererProps) => {
  const { targetRecordIdentifier } = useLayoutRenderingContext();

  if (widget.type === WidgetType.FIELDS && isDefined(targetRecordIdentifier)) {
    return (
      <FieldsWidgetRenderer
        widget={widget}
        objectNameSingular={targetRecordIdentifier.targetObjectNameSingular}
      />
    );
  }

  return <WidgetRendererContent widget={widget} />;
};
