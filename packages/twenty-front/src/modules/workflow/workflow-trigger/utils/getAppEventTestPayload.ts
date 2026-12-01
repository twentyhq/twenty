import { buildEventPropertyTestValues } from 'twenty-shared/application';
import { type InputJsonSchema } from 'twenty-shared/logic-function';

export type AppEventTestPayloadSource = {
  universalIdentifier: string;
  name: string;
  schema: Pick<InputJsonSchema, 'properties'>;
};

export const getAppEventTestPayload = (
  appEvent: AppEventTestPayloadSource | undefined,
): Record<string, unknown> => ({
  id: 'test-occurrence',
  type: appEvent?.name ?? null,
  occurredAt: new Date().toISOString(),
  properties: buildEventPropertyTestValues(appEvent?.schema ?? {}),
});
