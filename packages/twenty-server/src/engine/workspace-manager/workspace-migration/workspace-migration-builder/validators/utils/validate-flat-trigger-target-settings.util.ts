import { msg, t } from '@lingui/core/macro';
import { isNull, isString } from '@sniptt/guards';
import {
  AGENT_TRIGGER_CONVERSATION_SCOPES,
  AGENT_TRIGGER_LIMITS,
} from 'twenty-shared/application';
import { isDefined, isPlainObject, isValidUuid } from 'twenty-shared/utils';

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

const validateWorkflowTargetSettings = (
  targetSettings: unknown,
): TriggerTargetSettingsValidationError[] =>
  isPlainObject(targetSettings) &&
  isString(targetSettings.workflowVersionUniversalIdentifier) &&
  isValidUuid(targetSettings.workflowVersionUniversalIdentifier)
    ? []
    : [
        {
          code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
          message: t`A trigger that starts a workflow needs the version it was read from`,
          userFriendlyMessage: msg`A trigger that starts a workflow needs the version it was read from`,
        },
      ];

// An agent takes its instructions and conversation, a workflow the version to run, a logic function nothing
export const validateFlatTriggerTargetSettings = ({
  flatTrigger: {
    agentUniversalIdentifier,
    workflowUniversalIdentifier,
    targetSettings,
  },
}: {
  flatTrigger: Pick<
    UniversalFlatTrigger,
    | 'agentUniversalIdentifier'
    | 'workflowUniversalIdentifier'
    | 'targetSettings'
  >;
}): TriggerTargetSettingsValidationError[] => {
  if (isDefined(agentUniversalIdentifier)) {
    return validateAgentTargetSettings(targetSettings);
  }

  if (isDefined(workflowUniversalIdentifier)) {
    return validateWorkflowTargetSettings(targetSettings);
  }

  if (!isDefined(targetSettings)) {
    return [];
  }

  return [
    {
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`A trigger that starts a logic function takes no target settings`,
      userFriendlyMessage: msg`A trigger that starts a logic function takes no target settings`,
    },
  ];
};
