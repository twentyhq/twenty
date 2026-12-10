import { type ToolFrontComponentWithoutApprovalCard } from '@/application/toolFrontComponentWithoutApprovalCardType';
import { doNotTranslate } from '@/i18n/do-not-translate';

export const formatToolFrontComponentWithoutApprovalCard = ({
  logicFunctionName,
  frontComponentName,
  frontComponentUniversalIdentifier,
  usesToolCallApproval,
  usesApprovalCard,
}: ToolFrontComponentWithoutApprovalCard): string => {
  const missingUsages = [
    ...(usesToolCallApproval
      ? []
      : ['call useToolCallApproval() from twenty-sdk/front-component']),
    ...(usesApprovalCard
      ? []
      : ['render an ApprovalCard from twenty-ui/components/feedback']),
  ];

  return doNotTranslate(
    `Front component "${frontComponentName}" (${frontComponentUniversalIdentifier}) draws the calls of tool "${logicFunctionName}" but does not ${missingUsages.join(' or ')}. The chat shows it in place of its own approval card, so it must do both.`,
  );
};
