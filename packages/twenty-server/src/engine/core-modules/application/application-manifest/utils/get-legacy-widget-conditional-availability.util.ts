import { validateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type PageLayoutWidgetConditionalDisplay } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fromLegacyJsonLogicToConditionalAvailability } from 'src/engine/metadata-modules/page-layout-widget/utils/from-legacy-json-logic-to-conditional-availability.util';

export const getLegacyWidgetConditionalAvailability = (
  conditionalDisplay: PageLayoutWidgetConditionalDisplay | null | undefined,
) => {
  const node = fromLegacyJsonLogicToConditionalAvailability(conditionalDisplay);

  return isDefined(node) &&
    validateConditionalEvaluationNode({
      node,
      metadataName: 'pageLayoutWidget',
    }).isValid
    ? node
    : null;
};
