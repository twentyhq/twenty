import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { In, type Repository } from 'typeorm';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import {
  buildWorkspaceUninstallHookPayload,
  type UninstallHookPayload,
} from 'src/engine/core-modules/application/application-manifest/utils/build-workspace-uninstall-hook-payload.util';
import { isApplicationUninstallHookPending } from 'src/engine/core-modules/application/utils/is-application-uninstall-hook-pending.util';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

type ApplicationForUninstallHook = Pick<
  ApplicationEntity,
  | 'id'
  | 'uninstallLogicFunctionId'
  | 'uninstallHookCompletedForRequestedAt'
  | 'universalIdentifier'
  | 'version'
>;

@Injectable()
export class ApplicationUninstallService {
  private readonly logger = new Logger(ApplicationUninstallService.name);

  constructor(
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    // Sweeps every workspace with a pending uninstall request in one query,
    // so it filters on In(workspaceIds) rather than one request workspace.
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(ApplicationEntity)
    private readonly unscopedApplicationRepository: Repository<ApplicationEntity>,
    private readonly applicationService: ApplicationService,
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
  ) {}

  async runUninstallHooksForWorkspaceDeletion({
    workspaceId,
    workspaceDeletedAt,
  }: {
    workspaceId: string;
    workspaceDeletedAt: Date;
  }): Promise<void> {
    const applications =
      await this.applicationService.findManyApplications(workspaceId);
    const pendingApplications = applications.filter((application) =>
      isApplicationUninstallHookPending(application, workspaceDeletedAt),
    );
    const applicationUninstallHookFailures: string[] = [];

    for (const application of pendingApplications) {
      try {
        const hookErrorMessage =
          await this.runUninstallHookForWorkspaceDeletion({
            application,
            workspaceId,
            workspaceDeletedAt,
          });

        if (isDefined(hookErrorMessage)) {
          this.logger.warn(
            `workspace-deletion uninstall hook failed: ${application.universalIdentifier}: ${hookErrorMessage}`,
          );
          continue;
        }

        await this.applicationRepository.update(
          workspaceId,
          { id: application.id },
          { uninstallHookCompletedForRequestedAt: workspaceDeletedAt },
        );
      } catch (error) {
        const applicationUninstallHookFailure = `${application.universalIdentifier}: ${error instanceof Error ? error.message : String(error)}`;

        applicationUninstallHookFailures.push(applicationUninstallHookFailure);
        this.logger.warn(
          `workspace-deletion uninstall hook failed: ${applicationUninstallHookFailure}`,
        );
      }
    }

    if (isNonEmptyArray(applicationUninstallHookFailures)) {
      throw new ApplicationException(
        `Application uninstall hooks failed for workspace ${workspaceId}: ${applicationUninstallHookFailures.join('; ')}`,
        ApplicationExceptionCode.UNINSTALL_ERROR,
      );
    }
  }

  async runUninstallHooksForWorkspaceDeletionBestEffort({
    workspaceId,
    workspaceDeletedAt,
  }: {
    workspaceId: string;
    workspaceDeletedAt: Date;
  }): Promise<void> {
    try {
      await this.runUninstallHooksForWorkspaceDeletion({
        workspaceId,
        workspaceDeletedAt,
      });
    } catch (error) {
      this.logger.warn(
        `Uninstall hooks failed before hard deleting workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async findWorkspaceIdsWithPendingUninstallHooks(
    workspaceUninstallRequests: {
      workspaceId: string;
      uninstallRequestedAt: Date;
    }[],
  ): Promise<Set<string>> {
    if (!isNonEmptyArray(workspaceUninstallRequests)) {
      return new Set();
    }

    const applications = await this.unscopedApplicationRepository.find({
      select: [
        'workspaceId',
        'uninstallLogicFunctionId',
        'uninstallHookCompletedForRequestedAt',
      ],
      where: {
        workspaceId: In(
          workspaceUninstallRequests.map((request) => request.workspaceId),
        ),
      },
    });
    const uninstallRequestedAtByWorkspaceId = new Map(
      workspaceUninstallRequests.map((request) => [
        request.workspaceId,
        request.uninstallRequestedAt,
      ]),
    );
    const workspaceIdsWithPendingUninstallHooks = new Set<string>();

    for (const application of applications) {
      const uninstallRequestedAt = uninstallRequestedAtByWorkspaceId.get(
        application.workspaceId,
      );

      if (
        isDefined(uninstallRequestedAt) &&
        isApplicationUninstallHookPending(application, uninstallRequestedAt)
      ) {
        workspaceIdsWithPendingUninstallHooks.add(application.workspaceId);
      }
    }

    return workspaceIdsWithPendingUninstallHooks;
  }

  async runUninstallHookBestEffort({
    application,
    workspaceId,
  }: {
    application: ApplicationForUninstallHook;
    workspaceId: string;
  }): Promise<void> {
    try {
      const hookErrorMessage = await this.runUninstallHook({
        application,
        workspaceId,
        payload: { version: application.version ?? undefined },
      });

      if (isDefined(hookErrorMessage)) {
        this.logger.warn(
          `Uninstall hook failed for application ${application.universalIdentifier}: ${hookErrorMessage}`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Uninstall hook failed for application ${application.universalIdentifier}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async runUninstallHookForWorkspaceDeletion({
    application,
    workspaceId,
    workspaceDeletedAt,
  }: {
    application: ApplicationForUninstallHook;
    workspaceId: string;
    workspaceDeletedAt: Date;
  }): Promise<string | undefined> {
    return this.runUninstallHook({
      application,
      workspaceId,
      workspaceDeletionRequestTimestamp: workspaceDeletedAt.toISOString(),
      payload: buildWorkspaceUninstallHookPayload({
        applicationVersion: application.version,
        applicationUniversalIdentifier: application.universalIdentifier,
        workspaceId,
        uninstallRequestedAt: workspaceDeletedAt,
      }),
    });
  }

  private async runUninstallHook({
    application,
    workspaceId,
    payload,
    workspaceDeletionRequestTimestamp,
  }: {
    application: ApplicationForUninstallHook;
    workspaceId: string;
    payload: UninstallHookPayload;
    workspaceDeletionRequestTimestamp?: string;
  }): Promise<string | undefined> {
    if (!isDefined(application.uninstallLogicFunctionId)) {
      return undefined;
    }

    this.logger.log(
      `Executing uninstall hook for application ${application.universalIdentifier}`,
    );

    const logicFunctionExecutionResult =
      await this.logicFunctionExecutorService.execute({
        logicFunctionId: application.uninstallLogicFunctionId,
        workspaceId,
        payload,
        authContext: buildSystemAuthContext(workspaceId),
        shouldEnforceUsageLimits: false,
        shouldRefuseSuspendedWorkspace: false,
        ...(isDefined(workspaceDeletionRequestTimestamp)
          ? { workspaceDeletionRequestTimestamp }
          : {}),
      });

    return logicFunctionExecutionResult.error?.errorMessage;
  }
}
