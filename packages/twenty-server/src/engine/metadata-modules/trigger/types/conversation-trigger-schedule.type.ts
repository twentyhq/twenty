import {
  type CronTriggerSettings,
  type TriggerOnceSettings,
} from 'twenty-shared/application';

export type ConversationTriggerSchedule =
  | { type: 'ONCE'; settings: TriggerOnceSettings; expiresAt: null }
  | {
      type: 'CRON';
      settings: Pick<CronTriggerSettings, 'pattern'>;
      expiresAt: Date;
    };
