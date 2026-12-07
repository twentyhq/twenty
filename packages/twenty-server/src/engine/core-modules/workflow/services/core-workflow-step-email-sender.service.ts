import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { isStandaloneVariableString } from 'twenty-shared/workflow';

import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { isWorkflowDraftEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/guards/is-workflow-draft-email-action.guard';
import { isWorkflowSendEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/guards/is-workflow-send-email-action.guard';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const getEmailSenderId = (step: WorkflowAction | undefined) =>
  isDefined(step) &&
  (isWorkflowSendEmailAction(step) || isWorkflowDraftEmailAction(step))
    ? step.settings.input.connectedAccountId
    : undefined;

const isSenderUsableByRequester = ({
  connectedAccount,
  requesterUserWorkspaceId,
}: {
  connectedAccount: ConnectedAccountEntity | undefined;
  requesterUserWorkspaceId: string | null;
}): boolean => {
  if (!isDefined(connectedAccount) || isDefined(connectedAccount.archivedAt)) {
    return false;
  }

  if (!isDefined(requesterUserWorkspaceId)) {
    return connectedAccount.scope === 'WORKSPACE';
  }

  return isConnectedAccountUsableByCaller({
    connectedAccount,
    userWorkspaceId: requesterUserWorkspaceId,
  });
};

@Injectable()
export class CoreWorkflowStepEmailSenderService {
  constructor(
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
  ) {}

  async assertEmailSendersAreUsableOrThrow({
    workspaceId,
    previousSteps,
    steps,
    requesterUserWorkspaceId,
  }: {
    workspaceId: string;
    previousSteps: WorkflowAction[] | null;
    steps: WorkflowAction[] | null;
    requesterUserWorkspaceId: string | null;
  }): Promise<void> {
    const changedSenderIds = new Set<string>();

    for (const step of steps ?? []) {
      const senderId = getEmailSenderId(step);

      if (!isNonEmptyString(senderId) || isStandaloneVariableString(senderId)) {
        continue;
      }

      const previousSenderId = getEmailSenderId(
        previousSteps?.find((candidateStep) => candidateStep.id === step.id),
      );

      // A sender the step already holds stays, so other members can edit the rest of the step
      if (previousSenderId !== senderId) {
        changedSenderIds.add(senderId);
      }
    }

    if (changedSenderIds.size === 0) {
      return;
    }

    const connectedAccounts =
      await this.connectedAccountMetadataService.findByIds({
        ids: [...changedSenderIds].filter((senderId) => isValidUuid(senderId)),
        workspaceId,
      });
    const connectedAccountById = new Map(
      connectedAccounts.map((connectedAccount) => [
        connectedAccount.id,
        connectedAccount,
      ]),
    );

    for (const senderId of changedSenderIds) {
      if (
        !isSenderUsableByRequester({
          connectedAccount: connectedAccountById.get(senderId),
          requesterUserWorkspaceId,
        })
      ) {
        throw new WorkflowVersionStepException(
          `Connected account ${senderId} cannot be used as this step's sender`,
          WorkflowVersionStepExceptionCode.INVALID_REQUEST,
          {
            userFriendlyMessage: msg`Pick one of your own connected accounts as the sender.`,
          },
        );
      }
    }
  }
}
