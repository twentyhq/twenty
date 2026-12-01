import {
  type ConditionalEvaluationDevice,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';

import { type PageLayoutWidgetVisibilitySource } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-visibility-source.type';

export type PageLayoutWidgetVisibility =
  | { mode: 'EVERYONE' }
  | {
      mode: 'CONDITIONS';
      device: ConditionalEvaluationDevice | null;
      roles: string[];
    }
  | { mode: 'CUSTOM'; conditionalAvailability: ConditionalEvaluationNode }
  | {
      mode: 'LEGACY';
      conditionalAvailabilityExpression: PageLayoutWidgetVisibilitySource['conditionalAvailabilityExpression'];
      conditionalDisplay: PageLayoutWidgetVisibilitySource['conditionalDisplay'];
    };
