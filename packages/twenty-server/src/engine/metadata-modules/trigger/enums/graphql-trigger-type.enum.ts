import { registerEnumType } from '@nestjs/graphql';

import { type TriggerType } from 'twenty-shared/application';

import { type AuthorableTriggerType } from 'src/engine/metadata-modules/trigger/types/authorable-trigger-type.type';

export const GraphqlTriggerType = {
  CRON: 'CRON',
  DATABASE_EVENT: 'DATABASE_EVENT',
  APP_EVENT: 'APP_EVENT',
  ROUTE: 'ROUTE',
} as const satisfies Record<AuthorableTriggerType, TriggerType>;

registerEnumType(GraphqlTriggerType, { name: 'TriggerType' });
