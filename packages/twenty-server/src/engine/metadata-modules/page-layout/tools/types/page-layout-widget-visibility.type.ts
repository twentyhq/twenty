import {
  type ConditionalEvaluationDevice,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';

import { type PageLayoutWidgetDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/page-layout-widget.dto';

export type PageLayoutWidgetVisibilitySource = Pick<
  PageLayoutWidgetDTO,
  | 'conditionalAvailability'
  | 'conditionalAvailabilityExpression'
  | 'conditionalDisplay'
>;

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
