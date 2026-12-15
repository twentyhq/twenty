import { generateFieldWidgetInstanceId } from '@/page-layout/widgets/field/utils/generateFieldWidgetInstanceId';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';

export const useFieldWidgetInstanceId = ({
  widgetId,
  recordId,
  fieldName,
  isInSidePanel,
}: {
  widgetId: string;
  recordId: string;
  fieldName: string;
  isInSidePanel: boolean;
}) =>
  usePanePageScopedId(
    generateFieldWidgetInstanceId({
      widgetId,
      recordId,
      fieldName,
      isInSidePanel,
    }),
  );
