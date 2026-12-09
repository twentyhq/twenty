import { type FrontComponentManifest } from '@/application/frontComponentManifestType';
import { type LogicFunctionManifest } from '@/application/logicFunctionManifestType';
import { type ToolFrontComponentWithoutApprovalCard } from '@/application/toolFrontComponentWithoutApprovalCardType';
import { isDefined } from '@/utils/validation/isDefined';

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
