import {
  type AgentTriggerPromptDetails,
  type AgentTriggerRecordChange,
  agentTriggerRecordValuesSchema,
} from 'twenty-shared/ai';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { getRecordDisplayName } from 'src/engine/core-modules/record-crud/utils/get-record-display-name.util';
import { type AgentTriggerPayload } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/agent-trigger-payload.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildObjectIdByNameMaps } from 'src/engine/metadata-modules/flat-object-metadata/utils/build-object-id-by-name-maps.util';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';

type RecordChangeValues = Pick<
  AgentTriggerRecordChange,
  'before' | 'after' | 'diff'
>;

const toRecordValues = (value: unknown) => {
  const parsed = agentTriggerRecordValuesSchema.safeParse(value);

  return parsed.success ? parsed.data : undefined;
};

const pickRecordChangeValues = ({
  properties,
  action,
}: {
  properties: ObjectRecordEvent['properties'];
  action: DatabaseEventAction;
}): RecordChangeValues => {
  const before = toRecordValues(
    'before' in properties ? properties.before : undefined,
  );
  const after = toRecordValues(
    'after' in properties ? properties.after : undefined,
  );
  const diff = toRecordValues(
    'diff' in properties ? properties.diff : undefined,
  );

  switch (action) {
    case DatabaseEventAction.CREATED:
      return { after };
    case DatabaseEventAction.UPDATED:
      return { diff };
    case DatabaseEventAction.UPSERTED:
      return isDefined(diff) ? { diff } : { after };
    case DatabaseEventAction.DELETED:
    case DatabaseEventAction.DESTROYED:
      return { before };
    case DatabaseEventAction.RESTORED:
      return {};
  }
};

export const buildAgentTriggerPromptDetails = ({
  agentId,
  instructions,
  payload,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  agentId: string | null;
  instructions: string | null;
  payload: AgentTriggerPayload;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): AgentTriggerPromptDetails => {
  const trigger = { agentId, instructions };

  if (payload.type === 'CRON') {
    return { ...trigger, type: 'CRON' };
  }

  if (payload.type === 'APP_EVENT') {
    return {
      ...trigger,
      type: 'APP_EVENT',
      eventName: payload.occurrence.type,
    };
  }

  const { eventName, objectNameSingular, events } = payload;
  const { action } = parseEventNameOrThrow(eventName);
  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityMaps: flatObjectMetadataMaps,
    flatEntityId: buildObjectIdByNameMaps(flatObjectMetadataMaps)
      .idByNameSingular[objectNameSingular],
  });

  return {
    ...trigger,
    type: 'DATABASE_EVENT',
    eventName,
    objectNameSingular,
    records: events.map((event) => {
      const { properties } = event;
      const record =
        ('after' in properties ? properties.after : undefined) ??
        ('before' in properties ? properties.before : undefined);

      return {
        objectNameSingular,
        recordId: event.recordId,
        displayName:
          isPlainObject(record) && isDefined(flatObjectMetadata)
            ? getRecordDisplayName(
                record,
                flatObjectMetadata,
                flatFieldMetadataMaps,
              )
            : event.recordId,
        ...pickRecordChangeValues({ properties, action }),
      };
    }),
  };
};
