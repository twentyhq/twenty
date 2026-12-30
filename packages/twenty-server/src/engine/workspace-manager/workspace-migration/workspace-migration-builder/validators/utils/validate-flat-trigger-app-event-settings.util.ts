import { msg, t } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { type UniversalTriggerSettings } from 'twenty-shared/application';
import { parseStoredExpressionTree } from 'twenty-shared/expression';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { canEventStartTrigger } from 'src/engine/metadata-modules/event-metadata/utils/can-event-start-trigger.util';
import { isStandardTriggerEvent } from 'src/engine/metadata-modules/event-metadata/utils/is-standard-trigger-event.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateFlatTriggerAppEventSettings = ({
  universalSettings: {
    eventUniversalIdentifier,
    connectedAccountId,
    conditionTree,
  },
  triggerApplicationUniversalIdentifier,
  canListenToOtherApplications,
  flatEventMetadataMaps,
}: {
  universalSettings: Pick<
    UniversalTriggerSettings<'APP_EVENT'>,
    'eventUniversalIdentifier' | 'connectedAccountId' | 'conditionTree'
  >;
  triggerApplicationUniversalIdentifier: string;
  // Workflows and conversations receive the events of another application, and every target Twenty's own
  canListenToOtherApplications: boolean;
  flatEventMetadataMaps: MetadataUniversalFlatEntityMaps<'eventMetadata'>;
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  const errors: FlatEntityValidationError<TriggerExceptionCode>[] = [];

  const flatEventMetadata =
    isString(eventUniversalIdentifier) && isValidUuid(eventUniversalIdentifier)
      ? findFlatEntityByUniversalIdentifier({
          flatEntityMaps: flatEventMetadataMaps,
          universalIdentifier: eventUniversalIdentifier,
        })
      : undefined;

  if (!isDefined(flatEventMetadata)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`App event trigger references event "${eventUniversalIdentifier}", which was not found`,
      userFriendlyMessage: msg`An app event trigger references an event that does not exist`,
      value: eventUniversalIdentifier,
    });
  } else if (!canEventStartTrigger(flatEventMetadata)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`App event trigger references event "${eventUniversalIdentifier}", which cannot start a trigger`,
      userFriendlyMessage: msg`This event cannot start a trigger`,
      value: eventUniversalIdentifier,
    });
  } else if (
    !canListenToOtherApplications &&
    !isStandardTriggerEvent(flatEventMetadata.universalIdentifier) &&
    flatEventMetadata.applicationUniversalIdentifier !==
      triggerApplicationUniversalIdentifier
  ) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`App event trigger references event "${eventUniversalIdentifier}", which its application does not declare`,
      userFriendlyMessage: msg`An app event trigger can only listen to the events of its own application`,
      value: eventUniversalIdentifier,
    });
  }

  if (
    isDefined(connectedAccountId) &&
    !(isString(connectedAccountId) && isValidUuid(connectedAccountId))
  ) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`App event trigger connectedAccountId must be a UUID`,
      userFriendlyMessage: msg`An app event trigger names an invalid connected account`,
      value: connectedAccountId,
    });
  }

  if (
    isDefined(conditionTree) &&
    !isDefined(parseStoredExpressionTree({ tree: conditionTree }))
  ) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`The condition of an app event trigger is not a valid expression tree`,
      userFriendlyMessage: msg`The condition of a trigger is invalid`,
    });
  }

  return errors;
};
