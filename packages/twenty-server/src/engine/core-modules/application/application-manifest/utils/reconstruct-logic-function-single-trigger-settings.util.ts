import { type LogicFunctionManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatTriggerToTriggerManifestDefinition } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-trigger-to-trigger-manifest-definition.util';
import { isLogicFunctionSingleSettingTrigger } from 'src/engine/core-modules/application/application-manifest/utils/is-logic-function-single-setting-trigger.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatTriggersOfTarget } from 'src/engine/metadata-modules/flat-trigger/utils/find-flat-triggers-of-target.util';

type SingleTriggerSettings = Pick<
  LogicFunctionManifest,
  'cronTriggerSettings' | 'eventTriggerSettings' | 'httpRouteTriggerSettings'
>;

export const reconstructLogicFunctionSingleTriggerSettings = ({
  logicFunctionUniversalIdentifier,
  flatTriggerMaps,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  logicFunctionUniversalIdentifier: string;
} & Pick<
  AllFlatEntityMaps,
  'flatTriggerMaps' | 'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): SingleTriggerSettings =>
  findFlatTriggersOfTarget({
    flatTriggerMaps,
    targetUniversalForeignKey: 'logicFunctionUniversalIdentifier',
    targetUniversalIdentifier: logicFunctionUniversalIdentifier,
  })
    .filter(isLogicFunctionSingleSettingTrigger)
    .map((flatTrigger) =>
      fromFlatTriggerToTriggerManifestDefinition({
        flatTrigger,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
    )
    .filter(isDefined)
    .reduce<SingleTriggerSettings>((settings, trigger) => {
      switch (trigger.type) {
        case 'CRON':
          return { ...settings, cronTriggerSettings: trigger.settings };
        case 'EVENT':
          return { ...settings, eventTriggerSettings: trigger.settings };
        case 'ROUTE': {
          const {
            httpMethods: [httpMethod],
            ...routeSettings
          } = trigger.settings;

          return {
            ...settings,
            httpRouteTriggerSettings: { ...routeSettings, httpMethod },
          };
        }
      }
    }, {});
