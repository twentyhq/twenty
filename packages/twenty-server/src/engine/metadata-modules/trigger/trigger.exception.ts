import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum TriggerExceptionCode {
  TRIGGER_NOT_FOUND = 'TRIGGER_NOT_FOUND',
  TRIGGER_ALREADY_EXISTS = 'TRIGGER_ALREADY_EXISTS',
  INVALID_TRIGGER_INPUT = 'INVALID_TRIGGER_INPUT',
  TRIGGER_MISSING_TARGET = 'TRIGGER_MISSING_TARGET',
  TRIGGER_TARGET_NOT_FOUND = 'TRIGGER_TARGET_NOT_FOUND',
  TRIGGER_TARGET_NOT_ALLOWED = 'TRIGGER_TARGET_NOT_ALLOWED',
  ROUTE_AUTHENTICATION_CHANGE_NOT_ALLOWED = 'ROUTE_AUTHENTICATION_CHANGE_NOT_ALLOWED',
}

const getTriggerExceptionUserFriendlyMessage = (code: TriggerExceptionCode) => {
  switch (code) {
    case TriggerExceptionCode.TRIGGER_NOT_FOUND:
      return msg`Trigger not found.`;
    case TriggerExceptionCode.TRIGGER_ALREADY_EXISTS:
      return msg`Trigger already exists.`;
    case TriggerExceptionCode.INVALID_TRIGGER_INPUT:
      return msg`Invalid trigger.`;
    case TriggerExceptionCode.TRIGGER_MISSING_TARGET:
      return msg`A trigger must start exactly one logic function, agent or workflow.`;
    case TriggerExceptionCode.TRIGGER_TARGET_NOT_FOUND:
      return msg`The logic function, agent or workflow of the trigger was not found.`;
    case TriggerExceptionCode.TRIGGER_TARGET_NOT_ALLOWED:
      return msg`Only the application that owns the target can change its triggers.`;
    case TriggerExceptionCode.ROUTE_AUTHENTICATION_CHANGE_NOT_ALLOWED:
      return msg`Only a person or an API key can change whether a route requires authentication.`;
    default:
      assertUnreachable(code);
  }
};

export class TriggerException extends CustomException<TriggerExceptionCode> {
  constructor({
    message,
    code,
    userFriendlyMessage,
  }: {
    message: string;
    code: TriggerExceptionCode;
    userFriendlyMessage?: MessageDescriptor;
  }) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ?? getTriggerExceptionUserFriendlyMessage(code),
    });
  }
}
