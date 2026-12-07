import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { isStandaloneVariableString } from 'twenty-shared/workflow';
import { Repository } from 'typeorm';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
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

@Injectable()
export class CoreWorkflowStepEmailSenderService {
  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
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
    for (const step of steps ?? []) {
      const senderId = getEmailSenderId(step);

      // A variable resolves at run time to a workspace member's own account
      if (!isNonEmptyString(senderId) || isStandaloneVariableString(senderId)) {
        continue;
      }

      const previousSenderId = getEmailSenderId(
        previousSteps?.find((candidateStep) => candidateStep.id === step.id),
      );

      // A sender the step already holds stays, so other members can edit the rest of the step
      if (previousSenderId === senderId) {
        continue;
      }

      await this.assertSenderIsUsableOrThrow({
        workspaceId,
        senderId,
        requesterUserWorkspaceId,
      });
    }
  }

  private async assertSenderIsUsableOrThrow({
    workspaceId,
    senderId,
    requesterUserWorkspaceId,
  }: {
    workspaceId: string;
    senderId: string;
    requesterUserWorkspaceId: string | null;
  }): Promise<void> {
    const connectedAccount = isValidUuid(senderId)
      ? await this.connectedAccountRepository.findOne({
          where: { id: senderId, workspaceId },
        })
      : null;

    const isUsableByRequester =
      isDefined(connectedAccount) &&
      (isDefined(requesterUserWorkspaceId)
        ? isConnectedAccountUsableByCaller({
            connectedAccount,
            userWorkspaceId: requesterUserWorkspaceId,
          })
        : connectedAccount.scope === 'WORKSPACE');

    if (!isUsableByRequester) {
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
