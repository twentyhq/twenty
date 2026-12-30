import {
  CRON_TRIGGER_MAX_SPREAD_MS,
  CRON_TRIGGER_MIN_SPREAD_MS,
} from 'twenty-shared/logic-function';
import { TRIGGER_DATABASE_EVENT_ACTIONS } from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';
import { z } from 'zod';

const cronDefinitionSchema = z.strictObject({
  type: z.literal('CRON'),
  pattern: z
    .string()
    .describe(
      "Standard 5-field cron pattern in UTC (e.g. '0 9 * * 1' for every Monday at 9:00).",
    ),
  spreadMs: z
    .number()
    .optional()
    .describe(
      `Delays each workspace by a fixed share of this window, between ${CRON_TRIGGER_MIN_SPREAD_MS} and ${CRON_TRIGGER_MAX_SPREAD_MS} milliseconds.`,
    ),
});

const databaseEventDefinitionSchema = z.strictObject({
  type: z.literal('DATABASE_EVENT'),
  objectName: z
    .string()
    .optional()
    .describe(
      "Singular name of the object to listen to (e.g. 'opportunity'). Required for an agent; without it, a logic function runs for every object.",
    ),
  action: z
    .enum(TRIGGER_DATABASE_EVENT_ACTIONS)
    .optional()
    .describe(
      'What happens to the record. Required for an agent; without it, a logic function runs for every action.',
    ),
  watchedFieldNames: z
    .array(z.string())
    .optional()
    .describe(
      "Only for 'updated' and 'upserted': names of the fields that must change for the trigger to fire (e.g. 'stage', 'company').",
    ),
  condition: z
    .string()
    .optional()
    .describe(
      "Expression the record must meet for the trigger to fire, using the object's field names (e.g. \"stage == 'CUSTOMER' and previous.stage != 'CUSTOMER'\"). previous.<field> reads the value before an update. A relation to one record reads its target's fields (company.employees > 100).",
    ),
  batchMode: z
    .boolean()
    .optional()
    .describe(
      'When true, events fired close together are grouped into a single run.',
    ),
});

const appEventDefinitionSchema = z.strictObject({
  type: z.literal('APP_EVENT'),
  eventUniversalIdentifier: z
    .uuid()
    .describe('Universal identifier of the application event to listen to.'),
  connectedAccountId: z
    .uuid()
    .optional()
    .describe('Only events received through this connected account.'),
  condition: z
    .string()
    .optional()
    .describe(
      'Expression the event must meet for the trigger to fire (e.g. "event.status == \'paid\'").',
    ),
});

const routeDefinitionSchema = z.strictObject({
  type: z.literal('ROUTE'),
  path: z
    .string()
    .describe(
      "Path of the route, with optional parameters (e.g. '/orders/:id').",
    ),
  httpMethods: z.array(z.enum(HTTPMethod)).min(1),
  isAuthRequired: z
    .boolean()
    .describe(
      'Whether the caller must be authenticated. An agent cannot change it, and can only create a route that requires it.',
    ),
  forwardedRequestHeaders: z
    .array(z.string())
    .optional()
    .describe('Names of the request headers passed to the logic function.'),
});

export const triggerDefinitionSchema = z
  .discriminatedUnion('type', [
    cronDefinitionSchema,
    databaseEventDefinitionSchema,
    appEventDefinitionSchema,
    routeDefinitionSchema,
  ])
  .describe(
    'When the trigger fires. CRON: on a schedule. DATABASE_EVENT: when records change. APP_EVENT: when an application emits an event. ROUTE: when an http route is called (logic functions only).',
  );

export type TriggerDefinition = z.infer<typeof triggerDefinitionSchema>;
