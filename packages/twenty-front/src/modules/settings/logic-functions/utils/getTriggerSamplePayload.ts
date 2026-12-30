import { isDefined } from 'twenty-shared/utils';
import { HTTPMethod } from 'twenty-shared/types';

import { type TriggerRecordEvent } from '@/settings/logic-functions/types/TriggerRecordEvent';
import { type TriggerRouteSettings } from '@/triggers/types/TriggerSettings';

export type TriggerKind = 'http' | 'cron' | 'databaseEvent' | 'tool';

type ToolInputSchemaShape = {
  properties?: Record<string, { type?: string; default?: unknown }>;
};

const sampleValueForType = (type?: string): unknown => {
  switch (type) {
    case 'string':
      return '';
    case 'number':
    case 'integer':
      return 0;
    case 'boolean':
      return false;
    case 'array':
      return [];
    case 'object':
      return {};
    default:
      return null;
  }
};

export const buildToolPayloadFromSchema = (schema?: object): object => {
  const properties = (schema as ToolInputSchemaShape | undefined)?.properties;
  if (!isDefined(properties)) {
    return {};
  }
  const payload: Record<string, unknown> = {};
  for (const [key, prop] of Object.entries(properties)) {
    payload[key] = isDefined(prop.default)
      ? prop.default
      : sampleValueForType(prop.type);
  }
  return payload;
};

export const buildHttpPayload = (
  settings: Pick<TriggerRouteSettings, 'httpMethods' | 'path'>,
): object => {
  const httpMethod = settings.httpMethods.at(0);

  return {
    headers: {},
    queryStringParameters: {},
    pathParameters: {},
    body: httpMethod === HTTPMethod.GET ? null : {},
    isBase64Encoded: false,
    requestContext: {
      http: {
        method: httpMethod,
        path: `/s${settings.path}`,
      },
    },
  };
};

export const buildDatabaseEventPayload = (
  recordEvent: TriggerRecordEvent,
): object => {
  const { object, action, updatedFields } = recordEvent;

  return {
    name: `${object}.${action}`,
    objectMetadata: { nameSingular: object },
    properties: {
      after: {},
      before: action === 'created' ? null : {},
      updatedFields: updatedFields,
    },
  };
};
