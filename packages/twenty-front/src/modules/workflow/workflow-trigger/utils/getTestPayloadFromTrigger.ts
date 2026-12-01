import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import {
  type AppEventTestPayloadSource,
  getAppEventTestPayload,
} from '@/workflow/workflow-trigger/utils/getAppEventTestPayload';
import { assertUnreachable } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

export const getTestPayloadFromTrigger = ({
  trigger,
  appEvents,
}: {
  trigger: WorkflowTrigger;
  appEvents: AppEventTestPayloadSource[];
}): Record<string, unknown> | undefined => {
  switch (trigger.type) {
    case 'MANUAL':
    case 'CRON': {
      return undefined;
    }
    case 'APP_EVENT': {
      return getAppEventTestPayload(
        appEvents.find(
          (appEvent) =>
            appEvent.universalIdentifier ===
            trigger.settings.eventUniversalIdentifier,
        ),
      );
    }
    case 'WEBHOOK': {
      if (trigger.settings.httpMethod === 'POST') {
        return trigger.settings.expectedBody;
      }

      return undefined;
    }
    case 'DATABASE_EVENT': {
      throw new Error(
        doNotTranslate(
          'Test workflow is not supported for database event triggers',
        ),
      );
    }
    default: {
      return assertUnreachable(trigger, 'Unknown trigger type');
    }
  }
};
