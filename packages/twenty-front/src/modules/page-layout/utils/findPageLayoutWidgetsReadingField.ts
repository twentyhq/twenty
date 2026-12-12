import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { listConditionalEvaluationNodes } from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

export const findPageLayoutWidgetsReadingField = <
  TPageLayoutWidget extends Pick<PageLayoutWidget, 'conditionalAvailability'>,
>({
  pageLayoutWidgets,
  fieldUniversalIdentifier,
}: {
  pageLayoutWidgets: TPageLayoutWidget[];
  fieldUniversalIdentifier: string;
}): TPageLayoutWidget[] =>
  pageLayoutWidgets.filter(
    ({ conditionalAvailability }) =>
      isDefined(conditionalAvailability) &&
      listConditionalEvaluationNodes({ node: conditionalAvailability }).some(
        (node) =>
          node.type === 'FIELD' &&
          (node.fieldUniversalIdentifier === fieldUniversalIdentifier ||
            node.relationFieldUniversalIdentifier === fieldUniversalIdentifier),
      ),
  );
