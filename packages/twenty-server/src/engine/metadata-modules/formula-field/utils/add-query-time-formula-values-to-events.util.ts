import { isNonEmptyString } from '@sniptt/guards';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { type ObjectRecord } from 'twenty-shared/types';
import {
  isDefined,
  isNonEmptyArray,
  isQueryTimeFormulaFieldMetadata,
} from 'twenty-shared/utils';
import { In } from 'typeorm';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';

const findRecordAfter = (event: ObjectRecordEvent): ObjectRecord | undefined =>
  'after' in event.properties && isDefined(event.properties.after)
    ? (event.properties.after as ObjectRecord)
    : undefined;

// An event holds stored columns only: a query-time formula depends on who reads it, so the repository of
// that reader computes it. Returns new events and leaves the given ones, which other consumers share, as they are.
export const addQueryTimeFormulaValuesToEvents = async <
  TEvent extends ObjectRecordEvent,
>({
  events,
  repository,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  events: TEvent[];
  repository: Pick<WorkspaceRepository<ObjectRecord>, 'find'>;
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): Promise<TEvent[]> => {
  const queryTimeFormulaFieldNames = getFlatFieldsFromFlatObjectMetadata(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  )
    .filter(isQueryTimeFormulaFieldMetadata)
    .map(({ name }) => name);
  const recordIds = events
    .map((event) => findRecordAfter(event)?.id)
    .filter(isNonEmptyString);

  if (
    !isNonEmptyArray(queryTimeFormulaFieldNames) ||
    !isNonEmptyArray(recordIds)
  ) {
    return events;
  }

  const readRecordById = new Map(
    (
      await repository.find({
        where: { id: In(recordIds) },
        withDeleted: true,
      })
    ).map((readRecord) => [readRecord.id, readRecord]),
  );

  return events.map((event) => {
    const recordAfter = findRecordAfter(event);
    const readRecord = isDefined(recordAfter)
      ? readRecordById.get(recordAfter.id)
      : undefined;

    if (!isDefined(recordAfter) || !isDefined(readRecord)) {
      return event;
    }

    return {
      ...event,
      properties: {
        ...event.properties,
        after: {
          ...recordAfter,
          ...Object.fromEntries(
            queryTimeFormulaFieldNames
              .filter((fieldName) => fieldName in readRecord)
              .map((fieldName) => [fieldName, readRecord[fieldName]]),
          ),
        },
      },
    };
  });
};
