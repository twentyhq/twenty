import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type WorkflowAppEventTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

// Dispatch skips a trigger of another app that picked no account, so it would never fire
export const isAppEventTriggerMissingConnectedAccount = ({
  trigger,
  workflowApplicationId,
  event,
}: {
  trigger: Pick<WorkflowAppEventTrigger, 'settings'>;
  workflowApplicationId: string;
  event: Pick<FlatEventMetadata, 'applicationId' | 'schema'> | undefined;
}): boolean =>
  !isDefined(trigger.settings.connectedAccountId) &&
  isDefined(event) &&
  event.applicationId !== workflowApplicationId &&
  isDefined(getEventSchemaConnectionPropertyName(event.schema));
