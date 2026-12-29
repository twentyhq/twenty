import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString, isNull, isString } from '@sniptt/guards';
import { CONVERSATION_TRIGGER_LIMITS } from 'twenty-shared/application';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { isFlatTriggerExpired } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-expired.util';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { isCronPatternFiringMoreOftenThan } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/is-cron-pattern-firing-more-often-than.util';
import { validateFlatTriggerCronSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-cron-settings.util';

type ConversationFlatTrigger = Pick<
  UniversalFlatTrigger,
  | 'universalIdentifier'
  | 'type'
  | 'universalSettings'
  | 'inboxThreadId'
  | 'targetSettings'
  | 'expiresAt'
  | 'isPrivate'
  | 'createdByUserWorkspaceId'
>;

const buildError = ({
  message,
  userFriendlyMessage,
}: Pick<
  FlatEntityValidationError,
  'message' | 'userFriendlyMessage'
>): FlatEntityValidationError<TriggerExceptionCode> => ({
  code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
  message,
  userFriendlyMessage,
});

const validateTargetSettings = (
  targetSettings: unknown,
): FlatEntityValidationError<TriggerExceptionCode>[] => {
  const maxLength = CONVERSATION_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH;

  if (
    !isPlainObject(targetSettings) ||
    !isString(targetSettings.instructions) ||
    targetSettings.instructions.trim().length === 0 ||
    targetSettings.instructions.length > maxLength
  ) {
    return [
      buildError({
        message: t`A trigger that posts into a conversation needs instructions of at most ${maxLength} characters`,
        userFriendlyMessage: msg`A trigger that posts into a conversation needs instructions of at most ${maxLength} characters`,
      }),
    ];
  }

  return isNull(targetSettings.applicationId) ||
    isNonEmptyString(targetSettings.applicationId)
    ? []
    : [
        buildError({
          message: t`A trigger that posts into a conversation must state the application it was created through, or null`,
          userFriendlyMessage: msg`A trigger that posts into a conversation is invalid`,
        }),
      ];
};

const validateSchedule = (
  flatTrigger: ConversationFlatTrigger,
): FlatEntityValidationError<TriggerExceptionCode>[] => {
  if (isFlatTriggerOfType(flatTrigger, 'ONCE')) {
    return isDefined(flatTrigger.expiresAt)
      ? [
          buildError({
            message: t`A trigger that fires once takes no expiry`,
            userFriendlyMessage: msg`A trigger that fires once takes no expiry`,
          }),
        ]
      : [];
  }

  if (
    !isFlatTriggerOfType(flatTrigger, 'CRON') &&
    !isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT') &&
    !isFlatTriggerOfType(flatTrigger, 'APP_EVENT')
  ) {
    return [
      buildError({
        message: t`A trigger that posts into a conversation must be of type CRON, ONCE, DATABASE_EVENT or APP_EVENT`,
        userFriendlyMessage: msg`A trigger that posts into a conversation must follow a schedule, record changes or app events`,
      }),
    ];
  }

  const errors: FlatEntityValidationError<TriggerExceptionCode>[] = [];
  const { expiresAt } = flatTrigger;

  if (
    !isDefined(expiresAt) ||
    !(
      Date.parse(expiresAt) <=
      Date.now() + CONVERSATION_TRIGGER_LIMITS.MAX_LIFETIME_MS
    )
  ) {
    errors.push(
      buildError({
        message: t`A repeating trigger that posts into a conversation must expire within 30 days`,
        userFriendlyMessage: msg`A repeating trigger that posts into a conversation must expire within 30 days`,
      }),
    );
  }

  if (
    isFlatTriggerOfType(flatTrigger, 'CRON') &&
    validateFlatTriggerCronSettings({
      universalSettings: flatTrigger.universalSettings,
    }).length === 0 &&
    isCronPatternFiringMoreOftenThan({
      pattern: flatTrigger.universalSettings.pattern,
      intervalMs: CONVERSATION_TRIGGER_LIMITS.MIN_CRON_INTERVAL_MS,
    })
  ) {
    errors.push(
      buildError({
        message: t`A trigger that posts into a conversation cannot fire more than once an hour`,
        userFriendlyMessage: msg`A trigger that posts into a conversation cannot fire more than once an hour`,
      }),
    );
  }

  return errors;
};

export const validateFlatTriggerConversationTarget = ({
  flatTrigger,
  flatTriggerMaps,
}: {
  flatTrigger: ConversationFlatTrigger;
  flatTriggerMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<
          UniversalFlatTrigger,
          'universalIdentifier' | 'inboxThreadId' | 'expiresAt'
        >
      >
    >;
  };
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  const errors = [
    ...validateTargetSettings(flatTrigger.targetSettings),
    ...validateSchedule(flatTrigger),
  ];

  if (
    !flatTrigger.isPrivate ||
    !isDefined(flatTrigger.createdByUserWorkspaceId)
  ) {
    errors.push(
      buildError({
        message: t`A trigger that posts into a conversation must be private to a member`,
        userFriendlyMessage: msg`A trigger that posts into a conversation must be private to a member`,
      }),
    );
  }

  const otherConversationTriggerCount = Object.values(
    flatTriggerMaps.byUniversalIdentifier,
  ).filter(
    (otherFlatTrigger) =>
      isDefined(otherFlatTrigger) &&
      !isFlatTriggerExpired(otherFlatTrigger) &&
      otherFlatTrigger.inboxThreadId === flatTrigger.inboxThreadId &&
      otherFlatTrigger.universalIdentifier !== flatTrigger.universalIdentifier,
  ).length;
  const maxTriggers = CONVERSATION_TRIGGER_LIMITS.MAX_TRIGGERS_PER_CONVERSATION;

  if (otherConversationTriggerCount >= maxTriggers) {
    errors.push(
      buildError({
        message: t`A conversation cannot have more than ${maxTriggers} triggers`,
        userFriendlyMessage: msg`A conversation cannot have more than ${maxTriggers} triggers`,
      }),
    );
  }

  return errors;
};
