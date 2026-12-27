import { msg, t } from '@lingui/core/macro';
import { isNull } from '@sniptt/guards';
import {
  AGENT_TRIGGER_LIMITS,
  AGENT_TRIGGER_TYPES,
  agentTriggersSchema,
} from 'twenty-shared/application';
import { isPlainObject } from 'twenty-shared/utils';
import { type z } from 'zod';

import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

type AgentTriggerValidationError = FlatEntityValidationError<AiExceptionCode>;

const omitNullValues = (
  value: Record<string, unknown>,
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(value).filter(([, entryValue]) => !isNull(entryValue)),
  );

// API callers have always been allowed to send null for an optional key, which the shared schema refuses
const omitNullOptionalKeys = (trigger: unknown): unknown => {
  if (!isPlainObject(trigger)) {
    return trigger;
  }

  const { instructions, settings, ...optionalKeys } = trigger;

  return {
    ...omitNullValues(optionalKeys),
    instructions,
    settings: isPlainObject(settings) ? omitNullValues(settings) : settings,
  };
};

const getSettingsIssueMessage = ({
  settingsKey,
  code,
}: {
  settingsKey: PropertyKey | undefined;
  code: z.core.$ZodIssue['code'];
}): string => {
  switch (settingsKey) {
    case 'eventName':
      return t`Database event triggers need an event name such as "company.created"`;
    case 'updatedFields':
      return code === 'custom'
        ? t`Watched fields only apply to "updated" and "upserted" database event triggers`
        : t`Watched fields of a database event trigger must be field names`;
    case 'condition':
      return t`The condition of a database event trigger must be text`;
    case 'batchMode':
      return t`Batch mode of a database event trigger must be true or false`;
    case 'pattern':
      return t`Cron triggers need a valid cron pattern such as "0 9 * * 1"`;
    case 'eventUniversalIdentifier':
      return t`Agent app event trigger eventUniversalIdentifier must be a UUID`;
    default:
      return t`Agent trigger settings must be an object`;
  }
};

const getIssueMessage = ({ path, code }: z.core.$ZodIssue): string => {
  const [, triggerKey, settingsKey] = path;

  if (path.length === 0) {
    const maxTriggers = AGENT_TRIGGER_LIMITS.MAX_TRIGGERS_PER_AGENT;

    switch (code) {
      case 'too_big':
        return t`An agent cannot have more than ${maxTriggers} triggers`;
      case 'custom':
        return t`Agent trigger ids must be unique`;
      default:
        return t`Agent triggers must be a list`;
    }
  }

  switch (triggerKey) {
    case 'id':
      return t`Agent trigger ids must be UUIDs`;
    case 'isActive':
      return t`Agent trigger isActive must be true or false`;
    case 'instructions': {
      const maxLength = AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH;

      return code === 'too_big'
        ? t`Agent trigger instructions cannot exceed ${maxLength} characters`
        : t`Agent trigger instructions must be text or null`;
    }
    case 'conversation':
      return t`Agent trigger conversation scope must be "RUN" or "TRIGGER"`;
    case 'type': {
      const supportedTypes = AGENT_TRIGGER_TYPES.join(', ');

      return t`Agent trigger type must be one of: ${supportedTypes}`;
    }
    case 'settings':
      return getSettingsIssueMessage({ settingsKey, code });
    default:
      return t`Each agent trigger must be an object`;
  }
};

// Shape rules live in agentTriggersSchema; this only turns its issues into translated errors
export const validateAgentTriggers = ({
  triggers,
}: {
  triggers: unknown;
}): AgentTriggerValidationError[] => {
  const parsedTriggers = agentTriggersSchema.safeParse(
    Array.isArray(triggers) ? triggers.map(omitNullOptionalKeys) : triggers,
  );

  if (parsedTriggers.success) {
    return [];
  }

  return parsedTriggers.error.issues.map((issue) => ({
    code: AiExceptionCode.INVALID_AGENT_INPUT,
    message: getIssueMessage(issue),
    userFriendlyMessage: msg`An agent trigger is invalid`,
  }));
};
