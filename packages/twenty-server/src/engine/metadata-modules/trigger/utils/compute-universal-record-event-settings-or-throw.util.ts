import { type UniversalTriggerSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { deriveUniversalTriggerDatabaseEventSettings } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-trigger-database-event-settings.util';
import { type ConversationTriggerRecordEvent } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-record-event.type';
import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';
import { computeDatabaseEventTriggerSettingsOrThrow } from 'src/engine/workspace-event-emitter/utils/compute-database-event-trigger-settings-or-throw.util';

// Names are checked one by one: the derivation drops an unknown field while another one resolves
export const computeUniversalRecordEventSettingsOrThrow = ({
  recordEvent: { objectName, action, updatedFields = [], condition },
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  recordEvent: ConversationTriggerRecordEvent;
} & Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): UniversalTriggerSettings<'DATABASE_EVENT'> => {
  const settings = computeDatabaseEventTriggerSettingsOrThrow({
    settings: { eventName: `${objectName}.${action}`, condition },
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    throwInvalidCondition: ({ condition: invalidCondition, reason }) =>
      throwInvalidTriggerInput(
        `Condition "${invalidCondition}" is invalid: ${reason}`,
      ),
  });
  const deriveSettings = (watchedFieldNames: string[]) =>
    deriveUniversalTriggerDatabaseEventSettings({
      settings: { ...settings, updatedFields: watchedFieldNames },
      lookup: {
        objectMaps: [flatObjectMetadataMaps],
        fieldMaps: [flatFieldMetadataMaps],
      },
    });

  const universalSettings = deriveSettings(updatedFields);

  if (!isDefined(universalSettings?.objectMetadataUniversalIdentifier)) {
    return throwInvalidTriggerInput(`Object "${objectName}" was not found`);
  }

  if (updatedFields.length > 0 && action !== 'updated') {
    return throwInvalidTriggerInput(
      'Only the updated action can name updated fields',
    );
  }

  const unknownFieldName = updatedFields.find(
    (updatedField) =>
      !deriveSettings([
        updatedField,
      ])?.watchedFieldMetadataUniversalIdentifiers?.every(isDefined),
  );

  if (isDefined(unknownFieldName)) {
    return throwInvalidTriggerInput(
      `Object "${objectName}" has no field "${unknownFieldName}" that an update can change`,
    );
  }

  return universalSettings;
};
