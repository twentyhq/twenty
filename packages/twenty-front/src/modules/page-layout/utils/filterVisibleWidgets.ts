import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type WidgetVisibilityContext } from '@/page-layout/types/WidgetVisibilityContext';
import { evaluateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

type FilterVisibleWidgetsParams = {
  widgets: PageLayoutTab['widgets'];
  context: WidgetVisibilityContext;
  fields?: ExpressionFieldDescriptor[];
};

export const filterVisibleWidgets = ({
  widgets,
  context,
  fields,
}: FilterVisibleWidgetsParams): PageLayoutTab['widgets'] =>
  widgets.filter((widget) =>
    evaluateConditionalEvaluationNode({
      node: widget.conditionalAvailability,
      context,
      fields,
    }),
  );
