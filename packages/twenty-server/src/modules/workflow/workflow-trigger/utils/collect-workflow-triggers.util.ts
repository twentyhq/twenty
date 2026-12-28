import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type WorkflowAutomatedTriggerMaps } from 'src/engine/core-modules/workflow/types/workflow-automated-trigger-maps.type';
import {
  isCachedAppEventTrigger,
  isCachedCronTrigger,
  isCachedDatabaseEventTrigger,
} from 'src/engine/core-modules/workflow/utils/cached-workflow-automated-trigger.util';

export const collectWorkflowTriggers = (
  workflowAutomatedTriggerMaps: WorkflowAutomatedTriggerMaps,
): DispatchableTrigger<WorkflowTriggerTarget>[] =>
  Object.values(workflowAutomatedTriggerMaps.byWorkflowId).flatMap<
    DispatchableTrigger<WorkflowTriggerTarget>
  >((cachedTrigger) => {
    const base = {
      universalIdentifier: cachedTrigger.workflowId,
      applicationId: cachedTrigger.applicationId,
      target: {
        type: 'WORKFLOW' as const,
        workflowId: cachedTrigger.workflowId,
        coreWorkflowVersionId: cachedTrigger.coreWorkflowVersionId,
      },
    };

    if (isCachedCronTrigger(cachedTrigger)) {
      return [
        { ...base, type: 'CRON' as const, settings: cachedTrigger.settings },
      ];
    }

    if (isCachedDatabaseEventTrigger(cachedTrigger)) {
      const { eventName, filter } = cachedTrigger.settings;

      return [
        {
          ...base,
          type: 'DATABASE_EVENT' as const,
          settings: {
            eventName,
            filter,
            updatedFields:
              'fields' in cachedTrigger.settings
                ? cachedTrigger.settings.fields
                : undefined,
          },
        },
      ];
    }

    if (isCachedAppEventTrigger(cachedTrigger)) {
      return [
        {
          ...base,
          type: 'APP_EVENT' as const,
          settings: cachedTrigger.settings,
        },
      ];
    }

    return [];
  });
