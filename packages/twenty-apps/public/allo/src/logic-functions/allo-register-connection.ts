import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  alloRegisterConnectionFailureHandler,
  alloRegisterConnectionHandler,
} from 'src/logic-functions/handlers/allo-register-connection-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-register-connection',
  description:
    'Registers the Allo webhook that sends call.completed to Twenty for a new or reconnected Allo connection, and stores its signing secret.',
  timeoutSeconds: 60,
  handler: alloRegisterConnectionHandler,
  onJobFailure: alloRegisterConnectionFailureHandler,
});
