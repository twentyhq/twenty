import { msg, t } from '@lingui/core/macro';
import { isNull, isString } from '@sniptt/guards';
import {
  AGENT_TRIGGER_CONVERSATION_SCOPES,
  AGENT_TRIGGER_LIMITS,
} from 'twenty-shared/application';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

type TriggerTargetSettingsValidationError =
  FlatEntityValidationError<TriggerExceptionCode>;

const validateAgentTargetSettings = (
  targetSettings: unknown,
): TriggerTargetSettingsValidationError[] => {
  if (!isPlainObject(targetSettings)) {
    return [
      {
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`A trigger that starts an agent needs target settings`,
        userFriendlyMessage: msg`A trigger that starts an agent needs target settings`,
      },
    ];
  }

  const { instructions, conversation } = targetSettings;
  const errors: TriggerTargetSettingsValidationError[] = [];

  if (!isNull(instructions) && !isString(instructions)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Trigger instructions must be text or null`,
      userFriendlyMessage: msg`Trigger instructions must be text`,
    });
  }

  if (
    isString(instructions) &&
    instructions.length > AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH
  ) {
    const maxLength = AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH;

    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Trigger instructions cannot exceed ${maxLength} characters`,
      userFriendlyMessage: msg`Trigger instructions cannot exceed ${maxLength} characters`,
    });
  }

  if (
    isDefined(conversation) &&
    !(
      isPlainObject(conversation) &&
      AGENT_TRIGGER_CONVERSATION_SCOPES.some(
        (scope) => scope === conversation.scope,
      )
    )
  ) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Trigger conversation scope must be "RUN" or "TRIGGER"`,
      userFriendlyMessage: msg`Trigger conversation scope must be "RUN" or "TRIGGER"`,
    });
  }

  return errors;
};

// Only an agent takes settings: instructions and how its runs share a conversation
export const validateFlatTriggerTargetSettings = ({
  flatTrigger: { agentUniversalIdentifier, targetSettings },
}: {
  flatTrigger: Pick<
    UniversalFlatTrigger,
    'agentUniversalIdentifier' | 'targetSettings'
  >;
}): TriggerTargetSettingsValidationError[] => {
  if (isDefined(agentUniversalIdentifier)) {
    return validateAgentTargetSettings(targetSettings);
  }

  if (!isDefined(targetSettings)) {
    return [];
  }

  return [
    {
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Only a trigger that starts an agent takes target settings`,
      userFriendlyMessage: msg`Only a trigger that starts an agent takes target settings`,
    },
  ];
};
