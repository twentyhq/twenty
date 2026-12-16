import { type ConditionalEvaluationDevice } from 'twenty-shared/conditional-evaluation';

export const getConditionalAvailabilityDevice = ({
  isMobile,
  isInSidePanel,
}: {
  isMobile: boolean;
  isInSidePanel: boolean;
}): ConditionalEvaluationDevice =>
  isMobile || isInSidePanel ? 'MOBILE' : 'DESKTOP';
