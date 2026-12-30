import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { TriggerAppEventSettingsDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger-app-event-settings.dto';
import { TriggerCronSettingsDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger-cron-settings.dto';
import { TriggerDatabaseEventSettingsDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger-database-event-settings.dto';
import { TriggerRouteSettingsDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger-route-settings.dto';
import { type TriggerDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger.dto';
import {
  TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';
import { printTriggerCondition } from 'src/engine/metadata-modules/trigger/utils/print-trigger-condition.util';

const toTypedSettings = ({
  flatTrigger,
  condition,
}: {
  flatTrigger: FlatTrigger;
  condition: string | undefined;
}): Pick<TriggerDTO, 'type' | 'settings'> => {
  if (isFlatTriggerOfType(flatTrigger, 'CRON')) {
    return {
      type: 'CRON',
      settings: Object.assign(
        new TriggerCronSettingsDTO(),
        flatTrigger.settings,
      ),
    };
  }

  if (isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT')) {
    const { conditionTree: _conditionTree, ...settings } = flatTrigger.settings;

    return {
      type: 'DATABASE_EVENT',
      settings: Object.assign(new TriggerDatabaseEventSettingsDTO(), {
        ...settings,
        condition,
      }),
    };
  }

  if (isFlatTriggerOfType(flatTrigger, 'APP_EVENT')) {
    const { conditionTree: _conditionTree, ...settings } = flatTrigger.settings;

    return {
      type: 'APP_EVENT',
      settings: Object.assign(new TriggerAppEventSettingsDTO(), {
        ...settings,
        condition,
      }),
    };
  }

  if (isFlatTriggerOfType(flatTrigger, 'ROUTE')) {
    return {
      type: 'ROUTE',
      settings: Object.assign(
        new TriggerRouteSettingsDTO(),
        flatTrigger.settings,
      ),
    };
  }

  throw new TriggerException({
    message: `A ${flatTrigger.type} trigger belongs to a conversation`,
    code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
  });
};

export const fromFlatTriggerToTriggerDto = ({
  flatTrigger,
  ...maps
}: {
  flatTrigger: FlatTrigger;
} & Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): TriggerDTO => ({
  id: flatTrigger.id,
  universalIdentifier: flatTrigger.universalIdentifier,
  applicationId: flatTrigger.applicationId,
  isActive: flatTrigger.isActive,
  logicFunctionId: flatTrigger.logicFunctionId,
  agentId: flatTrigger.agentId,
  workflowId: flatTrigger.workflowId,
  targetSettings: flatTrigger.targetSettings,
  createdAt: new Date(flatTrigger.createdAt),
  updatedAt: new Date(flatTrigger.updatedAt),
  ...toTypedSettings({
    flatTrigger,
    condition: printTriggerCondition({
      settings: flatTrigger.settings,
      ...maps,
    }),
  }),
});
