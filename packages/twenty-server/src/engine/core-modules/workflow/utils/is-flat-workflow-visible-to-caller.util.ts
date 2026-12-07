import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { type CoreWorkflowReadCaller } from 'src/engine/core-modules/workflow/types/core-workflow-read-caller.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type PrivatableEntityVisibilityPredicate } from 'src/engine/permissions/metadata-permissions/types/privatable-entity-visibility-predicate.type';

export const isFlatWorkflowVisibleToCaller = ({
  flatWorkflow,
  isVisibleToCaller,
  callerApplication,
  workspaceCustomApplicationId,
}: CoreWorkflowReadCaller & {
  flatWorkflow: Pick<
    FlatWorkflow,
    'id' | 'isPrivate' | 'createdByUserWorkspaceId' | 'applicationId'
  >;
  isVisibleToCaller: PrivatableEntityVisibilityPredicate;
}): boolean =>
  isVisibleToCaller(flatWorkflow) &&
  canCallerReachApplication({
    callingApplication: callerApplication,
    applicationId: flatWorkflow.applicationId,
    operation: 'read',
    workspaceCustomApplicationId,
  });
