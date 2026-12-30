import {
  TRIGGER_DATABASE_EVENT_ACTIONS,
  type TriggerType,
} from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';
import { z } from 'zod';

const conditionSchema = z.string().nullish();

export const TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE = {
  CRON: z.strictObject({
    pattern: z.string(),
    spreadMs: z.number().nullish(),
  }),
  DATABASE_EVENT: z.strictObject({
    // Not nullable: a client sending back an object that no longer exists would listen to every object
    objectMetadataId: z.uuid().optional(),
    action: z.enum(TRIGGER_DATABASE_EVENT_ACTIONS).nullish(),
    watchedFieldMetadataIds: z.array(z.uuid()).nullish(),
    batchMode: z.boolean().nullish(),
    condition: conditionSchema,
  }),
  APP_EVENT: z.strictObject({
    eventUniversalIdentifier: z.uuid(),
    connectedAccountId: z.uuid().nullish(),
    condition: conditionSchema,
  }),
  ROUTE: z.strictObject({
    path: z.string(),
    httpMethods: z.array(z.enum(HTTPMethod)).min(1),
    isAuthRequired: z.boolean(),
    forwardedRequestHeaders: z.array(z.string()).nullish(),
  }),
} as const satisfies Record<Exclude<TriggerType, 'ONCE'>, z.ZodObject>;
