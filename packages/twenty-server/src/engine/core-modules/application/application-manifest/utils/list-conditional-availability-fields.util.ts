import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type DatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/types/database-event-trigger-manifest-lookup.type';
import { listDatabaseEventTriggerManifestConditionFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-condition-fields.util';

// Inactive fields stay readable so deactivating one doesn't break the app's sync or export
export const listConditionalAvailabilityFields = ({
  lookup,
  objectUniversalIdentifier,
}: {
  lookup: DatabaseEventTriggerManifestLookup;
  objectUniversalIdentifier: string | null | undefined;
}): ExpressionFieldDescriptor[] | undefined =>
  isDefined(objectUniversalIdentifier)
    ? listDatabaseEventTriggerManifestConditionFields({
        lookup,
        objectUniversalIdentifier,
        shouldIncludeInactiveFields: true,
      })
    : undefined;
