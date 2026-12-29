import { isDefined } from 'twenty-shared/utils';

import { computeDatabaseEventWatchedFieldName } from 'src/engine/core-modules/application/application-manifest/utils/compute-database-event-watched-field-name.util';

// Update events list a relation to one record by its own name (company) as well as by its join column (companyId)
export const isDatabaseEventFieldWatchedAs = ({
  field,
  watchedFieldName,
}: {
  field: Parameters<typeof computeDatabaseEventWatchedFieldName>[0];
  watchedFieldName: unknown;
}): boolean => {
  const eventFieldName = computeDatabaseEventWatchedFieldName(field);

  return (
    isDefined(eventFieldName) &&
    (watchedFieldName === eventFieldName || watchedFieldName === field.name)
  );
};
