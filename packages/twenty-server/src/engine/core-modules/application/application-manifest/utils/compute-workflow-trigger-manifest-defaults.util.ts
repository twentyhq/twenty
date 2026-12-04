import { type WorkflowTriggerManifest } from 'twenty-shared/application';
import { getOutputSchemaFromValue } from 'twenty-shared/logic-function';
import {
  WORKFLOW_TRIGGER_DEFAULT_NAMES,
  buildAppEventTriggerOutputSchema,
} from 'twenty-shared/workflow';
import { isDefined } from 'twenty-shared/utils';

import { type WorkflowManifestEventReference } from 'src/engine/core-modules/application/application-manifest/types/workflow-manifest-references.type';

import { assertNever } from 'src/utils/assert';

export const computeWorkflowTriggerManifestDefaults = ({
  trigger,
  appEvent,
}: {
  trigger: WorkflowTriggerManifest;
  appEvent?: WorkflowManifestEventReference;
}): { name: string; outputSchema: Record<string, unknown> } => {
  switch (trigger.type) {
    case 'MANUAL':
      // Not the builder's 'Launch manually', which would rename the manual trigger of every synced app
      return { name: 'Manual trigger', outputSchema: {} };
    case 'CRON':
      return { name: WORKFLOW_TRIGGER_DEFAULT_NAMES.CRON, outputSchema: {} };
    case 'DATABASE_EVENT':
      return {
        name: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT[
          trigger.settings.action
        ],
        outputSchema: {},
      };
    case 'WEBHOOK':
      return {
        name: WORKFLOW_TRIGGER_DEFAULT_NAMES.WEBHOOK,
        outputSchema:
          trigger.settings.httpMethod === 'POST'
            ? getOutputSchemaFromValue(trigger.settings.expectedBody)
            : {},
      };
    // Matches what the builder stores when the event is picked
    case 'APP_EVENT':
      return isDefined(appEvent)
        ? {
            name: appEvent.label,
            outputSchema: buildAppEventTriggerOutputSchema({
              name: appEvent.name,
              schema: appEvent.schema ?? {},
            }),
          }
        : { name: WORKFLOW_TRIGGER_DEFAULT_NAMES.APP_EVENT, outputSchema: {} };
    default:
      return assertNever(trigger);
  }
};
