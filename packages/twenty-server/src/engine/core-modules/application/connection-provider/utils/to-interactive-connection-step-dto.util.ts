import { InteractiveConnectionStatus } from 'src/engine/core-modules/application/connection-provider/dtos/interactive-connection-status.enum';
import { type InteractiveConnectionStepDTO } from 'src/engine/core-modules/application/connection-provider/dtos/interactive-connection-step.dto';
import { type InteractiveConnectionStepOutcome } from 'src/engine/core-modules/application/connection-provider/types/interactive-connection-step-outcome.type';

export const toInteractiveConnectionStepDTO = (
  outcome: InteractiveConnectionStepOutcome,
): InteractiveConnectionStepDTO => ({
  status: InteractiveConnectionStatus[outcome.status],
  flowId: outcome.status === 'IN_PROGRESS' ? outcome.flowId : null,
  screen: outcome.status === 'IN_PROGRESS' ? outcome.screen : null,
  connectedAccountId:
    outcome.status === 'CONNECTED' ? outcome.connectedAccountId : null,
});
