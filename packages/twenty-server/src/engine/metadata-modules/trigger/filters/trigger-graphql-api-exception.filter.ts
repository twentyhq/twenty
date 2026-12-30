import { Catch, type ExceptionFilter } from '@nestjs/common';

import { TriggerException } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { triggerGraphqlApiExceptionHandler } from 'src/engine/metadata-modules/trigger/utils/trigger-graphql-api-exception-handler.util';

@Catch(TriggerException)
export class TriggerGraphqlApiExceptionFilter implements ExceptionFilter {
  catch(exception: TriggerException) {
    return triggerGraphqlApiExceptionHandler(exception);
  }
}
