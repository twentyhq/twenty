import {
  type TriggerManifest,
  type TriggerManifestDefinition,
  type TriggerManifestTarget,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';
import { printTriggerCondition } from 'src/engine/metadata-modules/trigger/utils/print-trigger-condition.util';

const toTriggerManifestDefinition = ({
  flatTrigger,
  condition,
}: {
  flatTrigger: FlatTrigger;
  condition: string | undefined;
}): TriggerManifestDefinition | undefined => {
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

const toTriggerManifestTarget = ({
  logicFunctionUniversalIdentifier,
  agentUniversalIdentifier,
  targetSettings,
}: Pick<
  FlatTrigger,
  | 'logicFunctionUniversalIdentifier'
  | 'agentUniversalIdentifier'
  | 'targetSettings'
>): TriggerManifestTarget | undefined => {
  if (isDefined(logicFunctionUniversalIdentifier)) {
    return { logicFunctionUniversalIdentifier };
  }

  if (!isDefined(agentUniversalIdentifier)) {
    return undefined;
  }

  const manifestTargetSettings = {
    ...(isDefined(targetSettings?.instructions) && {
      instructions: targetSettings.instructions,
    }),
    ...(isDefined(targetSettings) &&
      'conversation' in targetSettings &&
      isDefined(targetSettings.conversation) && {
        conversation: targetSettings.conversation,
      }),
  };

  return {
    agentUniversalIdentifier,
    ...(Object.keys(manifestTargetSettings).length > 0 && {
      targetSettings: manifestTargetSettings,
    }),
  };
};

// Undefined for a trigger no definition can declare
export const fromFlatTriggerToTriggerManifest = ({
  flatTrigger,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  flatTrigger: FlatTrigger;
} & Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): TriggerManifest | undefined => {
  const target = toTriggerManifestTarget(flatTrigger);
  const definition = toTriggerManifestDefinition({
    flatTrigger,
    condition: printTriggerCondition({
      settings: flatTrigger.settings,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
  });

  return isDefined(target) && isDefined(definition)
    ? {
        universalIdentifier: flatTrigger.universalIdentifier,
        ...(!flatTrigger.isActive && { isActive: false }),
        ...target,
        ...definition,
      }
    : undefined;
};
