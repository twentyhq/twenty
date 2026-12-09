import { type FrontComponentManifest } from '@/application/frontComponentManifestType';
import { type LogicFunctionManifest } from '@/application/logicFunctionManifestType';
import { doNotTranslate } from '@/i18n/do-not-translate';
import { isDefined } from '@/utils/validation/isDefined';

export type ToolFrontComponentWithoutApprovalCard = {
  logicFunctionUniversalIdentifier: string;
  logicFunctionName: string;
  frontComponentUniversalIdentifier: string;
  frontComponentName: string;
  usesToolCallApproval: boolean;
  usesApprovalCard: boolean;
};

export const getToolFrontComponentsWithoutApprovalCard = ({
  manifest,
}: {
  manifest: {
    logicFunctions: Pick<
      LogicFunctionManifest,
      'universalIdentifier' | 'name' | 'toolTriggerSettings'
    >[];
    frontComponents: Pick<
      FrontComponentManifest,
      | 'universalIdentifier'
      | 'name'
      | 'componentName'
      | 'usesToolCallApproval'
      | 'usesApprovalCard'
    >[];
  };
}): ToolFrontComponentWithoutApprovalCard[] =>
  manifest.logicFunctions.flatMap((logicFunction) => {
    const frontComponentUniversalIdentifier =
      logicFunction.toolTriggerSettings?.frontComponentUniversalIdentifier;

    if (!isDefined(frontComponentUniversalIdentifier)) {
      return [];
    }

    const frontComponent = manifest.frontComponents.find(
      ({ universalIdentifier }) =>
        universalIdentifier === frontComponentUniversalIdentifier,
    );

    // Packages built before these flags existed leave them undefined and stay installable
    if (
      !isDefined(frontComponent?.usesToolCallApproval) ||
      !isDefined(frontComponent.usesApprovalCard) ||
      (frontComponent.usesToolCallApproval && frontComponent.usesApprovalCard)
    ) {
      return [];
    }

    return [
      {
        logicFunctionUniversalIdentifier: logicFunction.universalIdentifier,
        logicFunctionName:
          logicFunction.name ?? logicFunction.universalIdentifier,
        frontComponentUniversalIdentifier,
        frontComponentName: frontComponent.name ?? frontComponent.componentName,
        usesToolCallApproval: frontComponent.usesToolCallApproval,
        usesApprovalCard: frontComponent.usesApprovalCard,
      },
    ];
  });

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
