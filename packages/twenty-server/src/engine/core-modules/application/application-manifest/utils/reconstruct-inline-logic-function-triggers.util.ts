import { type LogicFunctionManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatTriggerToTriggerManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-trigger-to-trigger-manifest.util';
import { isInlineLogicFunctionTrigger } from 'src/engine/core-modules/application/application-manifest/utils/is-inline-logic-function-trigger.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatTriggersOfTarget } from 'src/engine/metadata-modules/flat-trigger/utils/find-flat-triggers-of-target.util';

type InlineTriggerSettings = Pick<
  LogicFunctionManifest,
  'cronTriggerSettings' | 'eventTriggerSettings' | 'httpRouteTriggerSettings'
>;

export const reconstructInlineLogicFunctionTriggers = ({
  logicFunctionUniversalIdentifier,
  flatTriggerMaps,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  logicFunctionUniversalIdentifier: string;
} & Pick<
  AllFlatEntityMaps,
  'flatTriggerMaps' | 'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): InlineTriggerSettings =>
  findFlatTriggersOfTarget({
    flatTriggerMaps,
    targetUniversalForeignKey: 'logicFunctionUniversalIdentifier',
    targetUniversalIdentifier: logicFunctionUniversalIdentifier,
  })
    .filter(isInlineLogicFunctionTrigger)
    .map((flatTrigger) =>
      fromFlatTriggerToTriggerManifest({
        flatTrigger,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
    )
    .filter(isDefined)
    .reduce<InlineTriggerSettings>((settings, trigger) => {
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
