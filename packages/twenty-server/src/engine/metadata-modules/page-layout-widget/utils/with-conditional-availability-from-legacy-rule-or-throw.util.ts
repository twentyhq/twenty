import { isNonEmptyString } from '@sniptt/guards';
import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
  validateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { fromLegacyJsonLogicToConditionalAvailability } from 'src/engine/metadata-modules/page-layout-widget/utils/from-legacy-json-logic-to-conditional-availability.util';

type PageLayoutWidgetRuleInput = {
  conditionalAvailabilityExpression?: string | null;
  conditionalDisplay?: unknown;
  conditionalAvailability?: ConditionalEvaluationNode | null;
};

const buildUnreadableLegacyRuleException = (reason: string) =>
  new PageLayoutWidgetException(
    `The visibility rule of the widget cannot be read: ${reason}`,
    PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
  );

// TODO(@neo773): API callers can still send a rule as text or json-logic only; goes with those two input fields
export const withConditionalAvailabilityFromLegacyRuleOrThrow = <
  TPageLayoutWidgetRuleInput extends PageLayoutWidgetRuleInput,
>(
  pageLayoutWidgetRuleInput: TPageLayoutWidgetRuleInput,
): TPageLayoutWidgetRuleInput => {
  const { conditionalAvailabilityExpression, conditionalDisplay } =
    pageLayoutWidgetRuleInput;

  if (pageLayoutWidgetRuleInput.conditionalAvailability !== undefined) {
    return pageLayoutWidgetRuleInput;
  }

  if (
    conditionalAvailabilityExpression === undefined &&
    conditionalDisplay === undefined
  ) {
    return pageLayoutWidgetRuleInput;
  }

  if (isNonEmptyString(conditionalAvailabilityExpression)) {
    const parseResult = parseConditionalEvaluationExpression({
      expression: conditionalAvailabilityExpression,
      metadataName: 'pageLayoutWidget',
    });

    if (!parseResult.isValid) {
      throw buildUnreadableLegacyRuleException(parseResult.errorMessage);
    }

    return {
      ...pageLayoutWidgetRuleInput,
      conditionalAvailability: parseResult.node,
    };
  }

  if (!isDefined(conditionalDisplay)) {
    return { ...pageLayoutWidgetRuleInput, conditionalAvailability: null };
  }

  const node = fromLegacyJsonLogicToConditionalAvailability(conditionalDisplay);

  if (!isDefined(node)) {
    throw buildUnreadableLegacyRuleException(
      'its json-logic uses a form the tree cannot express',
    );
  }

  const validationResult = validateConditionalEvaluationNode({
    node,
    metadataName: 'pageLayoutWidget',
  });

  if (!validationResult.isValid) {
    throw buildUnreadableLegacyRuleException(validationResult.errorMessage);
  }

  return { ...pageLayoutWidgetRuleInput, conditionalAvailability: node };
};
