import {
  type AppConnection,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { findOwnWhatsappConnections } from 'src/logic-functions/utils/find-own-whatsapp-connections.util';

export const findOwnWhatsappConnection = async (
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<AppConnection | undefined> =>
  (await findOwnWhatsappConnections(context))[0];
