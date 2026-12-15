import { buildEventPropertyTestValues } from 'twenty-shared/application';
import { type InputJsonSchema } from 'twenty-shared/logic-function';

export type AppEventTestPayloadSource = {
  universalIdentifier: string;
  name: string;
  schema: Pick<InputJsonSchema, 'properties'>;
};

export type AppEventTestPayload = {
  id: string;
  type: string;
  occurredAt: string;
  properties: Record<string, unknown>;
};

export const getAppEventTestPayload = (
  appEvent: Pick<AppEventTestPayloadSource, 'name' | 'schema'>,
): AppEventTestPayload => ({
  id: 'test-occurrence',
  type: appEvent.name,
  occurredAt: new Date().toISOString(),
  properties: buildEventPropertyTestValues(appEvent.schema),
});
