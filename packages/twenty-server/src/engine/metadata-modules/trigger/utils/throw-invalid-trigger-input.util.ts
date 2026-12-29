import {
  TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';

export const throwInvalidTriggerInput = (message: string): never => {
  throw new TriggerException({
    message,
    code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
  });
};
