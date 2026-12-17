import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';

// Dispatch skips a trigger of another app that picked no account, so it would never fire
export const isAppEventTriggerMissingConnectedAccount = ({
  connectedAccountId,
  workflowApplicationId,
  event,
}: {
  connectedAccountId: string | undefined;
  workflowApplicationId: string;
  event:
    | { applicationId: string; schema: Pick<InputJsonSchema, 'properties'> }
    | undefined;
}): boolean =>
  !isDefined(connectedAccountId) &&
  isDefined(event) &&
  event.applicationId !== workflowApplicationId &&
  isDefined(getEventSchemaConnectionPropertyName(event.schema));
