import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import {
  type AppEventTestPayloadSource,
  getAppEventTestPayload,
} from '@/workflow/workflow-trigger/utils/getAppEventTestPayload';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';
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
      const appEvent = appEvents.find(
        (candidate) =>
          candidate.universalIdentifier ===
          trigger.settings.eventUniversalIdentifier,
      );

      if (!isDefined(appEvent)) {
        throw new Error(
          doNotTranslate(
            'The app event of this trigger is no longer installed',
          ),
        );
      }

      return getAppEventTestPayload(appEvent);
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
