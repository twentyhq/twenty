import { type FrontComponentManifest } from '@/application/frontComponentManifestType';
import { type LogicFunctionManifest } from '@/application/logicFunctionManifestType';
import { doNotTranslate } from '@/i18n/do-not-translate';
import { isDefined } from '@/utils/validation/isDefined';

export type ToolFrontComponentWithoutApprovalCard = {
  logicFunctionUniversalIdentifier: string;
  logicFunctionName: string;
  frontComponentUniversalIdentifier: string;
  frontComponentName: string;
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
      frontComponent?.usesToolCallApproval !== true ||
      frontComponent.usesApprovalCard !== false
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
      },
    ];
  });

export const formatToolFrontComponentWithoutApprovalCard = ({
  logicFunctionName,
  frontComponentName,
  frontComponentUniversalIdentifier,
}: ToolFrontComponentWithoutApprovalCard): string =>
  doNotTranslate(
    `Front component "${frontComponentName}" (${frontComponentUniversalIdentifier}) answers the approvals of tool "${logicFunctionName}" with useToolCallApproval but does not use ApprovalCard from twenty-ui/components/feedback. Draw the approval with an ApprovalCard.`,
  );
