import {
  type CronTriggerSettings,
  type TriggerOnceSettings,
} from 'twenty-shared/application';

import { type ConversationTriggerAppEvent } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-app-event.type';
import { type ConversationTriggerRecordEvent } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-record-event.type';

export type ConversationTriggerSchedule =
  | { type: 'ONCE'; settings: TriggerOnceSettings; expiresAt: null }
  | {
      type: 'CRON';
      settings: Pick<CronTriggerSettings, 'pattern'>;
      expiresAt: Date;
    }
  | {
      type: 'DATABASE_EVENT';
      settings: ConversationTriggerRecordEvent;
      expiresAt: Date;
    }
  | {
      type: 'APP_EVENT';
      settings: ConversationTriggerAppEvent;
      expiresAt: Date;
    };
