import { type TriggerManifestDefinition } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';
import { printTriggerCondition } from 'src/engine/metadata-modules/trigger/utils/print-trigger-condition.util';

// Undefined for a trigger no definition can declare
export const fromFlatTriggerToTriggerManifestDefinition = ({
  flatTrigger,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  flatTrigger: FlatTrigger;
} & Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): TriggerManifestDefinition | undefined => {
  const condition = printTriggerCondition({
    settings: flatTrigger.settings,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });

  if (isFlatTriggerOfType(flatTrigger, 'CRON')) {
    return { type: 'CRON', settings: flatTrigger.universalSettings };
  }

  if (isFlatTriggerOfType(flatTrigger, 'ROUTE')) {
    const { path, ...routeSettings } = flatTrigger.universalSettings;

    return isDefined(path)
      ? { type: 'ROUTE', settings: { path, ...routeSettings } }
      : undefined;
  }

  if (isFlatTriggerOfType(flatTrigger, 'APP_EVENT')) {
    return {
      type: 'EVENT',
      settings: {
        on: 'appEvent',
        eventUniversalIdentifier:
          flatTrigger.universalSettings.eventUniversalIdentifier,
        ...(isDefined(condition) && { condition }),
      },
    };
  }

  if (
    !isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT') ||
    !isTriggerDatabaseEventSettingsResolved(flatTrigger.universalSettings)
  ) {
    return undefined;
  }

  const {
    objectMetadataUniversalIdentifier,
    action,
    watchedFieldMetadataUniversalIdentifiers = [],
    batchMode,
  } = flatTrigger.universalSettings;
  const watchedFieldUniversalIdentifiers =
    watchedFieldMetadataUniversalIdentifiers.filter(isDefined);

  return {
    type: 'EVENT',
    settings: {
      on: 'recordEvent',
      ...(isDefined(objectMetadataUniversalIdentifier) && {
        objectUniversalIdentifier: objectMetadataUniversalIdentifier,
      }),
      action: action ?? '*',
      ...(isNonEmptyArray(watchedFieldUniversalIdentifiers) && {
        watchedFieldUniversalIdentifiers,
      }),
      ...(isDefined(condition) && { condition }),
      ...(isDefined(batchMode) && { batchMode }),
    },
  };
};
