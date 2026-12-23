import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Args, Int, Mutation, Query } from '@nestjs/graphql';

import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { ApplicationInstallService } from 'src/engine/core-modules/application/application-install/application-install.service';
import { TriggerInstallApplicationJobResultDTO } from 'src/engine/core-modules/application/application-install/dtos/trigger-install-application-job-result.dto';
import { TriggerInstallApplicationJobInput } from 'src/engine/core-modules/application/application-install/dtos/trigger-install-application-job.input';
import { TriggerInstallApplicationInput } from 'src/engine/core-modules/application/application-install/dtos/trigger-install-application.input';
import { TriggerInstallApplicationResultDTO } from 'src/engine/core-modules/application/application-install/dtos/trigger-install-application-result.dto';
import { TriggerUninstallApplicationJobResultDTO } from 'src/engine/core-modules/application/application-install/dtos/trigger-uninstall-application-job-result.dto';
import { TriggerUninstallApplicationJobInput } from 'src/engine/core-modules/application/application-install/dtos/trigger-uninstall-application-job.input';
import { TriggerUninstallApplicationInput } from 'src/engine/core-modules/application/application-install/dtos/trigger-uninstall-application.input';
import { TriggerUninstallApplicationResultDTO } from 'src/engine/core-modules/application/application-install/dtos/trigger-uninstall-application-result.dto';
import { ApplicationLifecycleJobService } from 'src/engine/core-modules/application/application-install/services/application-lifecycle-job.service';
import { ApplicationUninstallRunnerService } from 'src/engine/core-modules/application/application-install/services/application-uninstall-runner.service';
import { UninstallApplicationInput } from 'src/engine/core-modules/application/application-manifest/dtos/uninstall-application.input';
import { MarketplaceQueryService } from 'src/engine/core-modules/application/application-marketplace/marketplace-query.service';
import { ApplicationRegistrationExceptionFilter } from 'src/engine/core-modules/application/application-registration/application-registration-exception-filter';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { ApplicationDTO } from 'src/engine/core-modules/application/dtos/application.dto';
import { UpdateApplicationInput } from 'src/engine/core-modules/application/dtos/update-application.input';
import { getCallingApplicationFromAuthContext } from 'src/engine/core-modules/application/utils/get-calling-application-from-auth-context.util';
import { getScopedCallingApplication } from 'src/engine/core-modules/application/utils/get-scoped-calling-application.util';
import { resolveTargetApplicationOrThrow } from 'src/engine/core-modules/application/utils/resolve-target-application-or-throw.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { JobStatusDTO } from 'src/engine/core-modules/message-queue/dtos/job-status.dto';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ApplicationTargetArg } from 'src/engine/decorators/auth/application-target-arg.decorator';
import { ApplicationTargetArgs } from 'src/engine/decorators/auth/application-target-args.decorator';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { InFlightDeferredWorkspaceOperationsService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/in-flight-deferred-workspace-operations.service';
import { ApplicationTargetGuard } from 'src/engine/guards/application-target.guard';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

const APPLICATION_INSTALL_READ_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [PermissionFlagType.APPLICATIONS],
};

const APPLICATION_INSTALL_READ_ONE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};

const APPLICATION_INSTALL_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: false,
  },
  requiredPermissionFlags: [PermissionFlagType.APPLICATIONS],
};

@UsePipes(ResolverValidationPipe)
@MetadataResolver()
@UseFilters(
  ApplicationExceptionFilter,
  ApplicationRegistrationExceptionFilter,
  AuthGraphqlApiExceptionFilter,
)
@UseInterceptors(WorkspaceMigrationGraphqlApiExceptionInterceptor)
export class ApplicationInstallResolver {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly applicationInstallService: ApplicationInstallService,
    private readonly marketplaceQueryService: MarketplaceQueryService,
    private readonly applicationLifecycleJobService: ApplicationLifecycleJobService,
    private readonly applicationUninstallRunnerService: ApplicationUninstallRunnerService,
    private readonly inFlightDeferredWorkspaceOperationsService: InFlightDeferredWorkspaceOperationsService,
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  @Query(() => [ApplicationDTO])
  @UseGuards(AccessPolicyGuard(APPLICATION_INSTALL_READ_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async findManyApplications(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    return this.applicationService.findManyApplications(workspaceId);
  }

  @Query(() => ApplicationDTO)
  @UseGuards(AccessPolicyGuard(APPLICATION_INSTALL_READ_ONE_ACCESS_POLICY))
  async findOneApplication(
    @AuthContext() authContext: WorkspaceAuthContext,
    @Args('id', { type: () => UUIDScalarType, nullable: true }) id?: string,
    @Args('universalIdentifier', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    universalIdentifier?: string,
  ) {
    const callingApplication =
      getCallingApplicationFromAuthContext(authContext);

    if (
      !isDefined(getScopedCallingApplication(callingApplication)) &&
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.APPLICATIONS,
      }))
    ) {
      throw buildPermissionFlagDeniedException();
    }

    const { targetApplicationId, targetApplicationUniversalIdentifier } =
      resolveTargetApplicationOrThrow({
        callingApplication,
        applicationId: id,
        applicationUniversalIdentifier: universalIdentifier,
      });

    return await this.applicationService.findOneApplicationOrThrow({
      id: targetApplicationId,
      universalIdentifier: targetApplicationUniversalIdentifier,
      workspaceId: authContext.workspace.id,
    });
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use installApplication instead',
  })
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async installMarketplaceApp(
    @ApplicationTargetArg('universalIdentifier', {
      kind: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    universalIdentifier: string,
    @Args('version', { type: () => String, nullable: true })
    version: string | undefined,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<boolean> {
    await this.installRegisteredApplication({
      universalIdentifier,
      version,
      workspaceId: workspace.id,
    });

    return true;
  }

  @Mutation(() => ApplicationDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async installApplication(
    @ApplicationTargetArg('universalIdentifier', {
      kind: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    universalIdentifier: string,
    @Args('version', { type: () => String, nullable: true })
    version: string | undefined,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    await this.installRegisteredApplication({
      universalIdentifier,
      version,
      workspaceId: workspace.id,
    });

    return this.applicationService.findOneApplicationOrThrow({
      universalIdentifier,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => TriggerInstallApplicationResultDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async triggerInstallApplication(
    @ApplicationTargetArg<TriggerInstallApplicationInput>('input', {
      kind: 'applicationUniversalIdentifier',
      idKey: 'universalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    { universalIdentifier }: TriggerInstallApplicationInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<TriggerInstallApplicationResultDTO> {
    return this.applicationLifecycleJobService.triggerInstallApplication({
      universalIdentifier,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => TriggerUninstallApplicationResultDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async triggerUninstallApplication(
    @ApplicationTargetArg<TriggerUninstallApplicationInput>('input', {
      kind: 'applicationUniversalIdentifier',
      idKey: 'universalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    { universalIdentifier }: TriggerUninstallApplicationInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<TriggerUninstallApplicationResultDTO> {
    return this.applicationLifecycleJobService.triggerUninstallApplication({
      universalIdentifier,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => TriggerInstallApplicationJobResultDTO, {
    deprecationReason: 'Use triggerInstallApplication instead',
  })
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async triggerInstallApplicationJob(
    @ApplicationTargetArg<TriggerInstallApplicationJobInput>('input', {
      kind: 'applicationUniversalIdentifier',
      idKey: 'universalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    { universalIdentifier }: TriggerInstallApplicationJobInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<TriggerInstallApplicationJobResultDTO> {
    return this.applicationLifecycleJobService.triggerInstallApplication({
      universalIdentifier,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => TriggerUninstallApplicationJobResultDTO, {
    deprecationReason: 'Use triggerUninstallApplication instead',
  })
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async triggerUninstallApplicationJob(
    @ApplicationTargetArg<TriggerUninstallApplicationJobInput>('input', {
      kind: 'applicationUniversalIdentifier',
      idKey: 'universalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    { universalIdentifier }: TriggerUninstallApplicationJobInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<TriggerUninstallApplicationJobResultDTO> {
    return this.applicationLifecycleJobService.triggerUninstallApplication({
      universalIdentifier,
      workspaceId: workspace.id,
    });
  }

  @Query(() => JobStatusDTO, { nullable: true })
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_READ_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async findInstallApplicationJobStatus(
    @ApplicationTargetArg('universalIdentifier', {
      kind: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    universalIdentifier: string,
    @Args('jobId', { type: () => String, nullable: true })
    jobId: string | undefined,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<JobStatusDTO | null> {
    return this.applicationLifecycleJobService.findInstallApplicationJobStatus({
      universalIdentifier,
      workspaceId: workspace.id,
      jobId,
    });
  }

  @Query(() => JobStatusDTO, { nullable: true })
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_READ_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async findUninstallApplicationJobStatus(
    @ApplicationTargetArg('universalIdentifier', {
      kind: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    universalIdentifier: string,
    @Args('jobId', { type: () => String, nullable: true })
    jobId: string | undefined,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<JobStatusDTO | null> {
    return this.applicationLifecycleJobService.findUninstallApplicationJobStatus(
      { universalIdentifier, workspaceId: workspace.id, jobId },
    );
  }

  @Query(() => Int)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_READ_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async findApplicationPendingDeferredOperationCount(
    @ApplicationTargetArg('universalIdentifier', {
      kind: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    universalIdentifier: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<number> {
    return this.inFlightDeferredWorkspaceOperationsService.countApplicationOperationsInProgress(
      {
        workspaceId: workspace.id,
        applicationUniversalIdentifier: universalIdentifier,
      },
    );
  }

  private async installRegisteredApplication(params: {
    universalIdentifier: string;
    version: string | undefined;
    workspaceId: string;
  }): Promise<void> {
    const registration =
      await this.marketplaceQueryService.findRegistrationByUniversalIdentifier(
        params.universalIdentifier,
      );

    await this.applicationInstallService.installApplication({
      appRegistrationId: registration.id,
      version: params.version,
      workspaceId: params.workspaceId,
      hasUserApprovedCapabilities: true,
    });
  }

  @Mutation(() => ApplicationDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async updateApplication(
    @ApplicationTargetArg(
      'id',
      { kind: 'applicationId', requireApplicationRegistrationOwnership: false },
      { type: () => UUIDScalarType },
    )
    id: string,
    @Args('input') input: UpdateApplicationInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    const application =
      await this.applicationService.findOneApplicationWithRelationsOrThrow({
        id,
        workspaceId,
      });

    if (
      input.autoUpgrade === false &&
      (await this.applicationService.isAutoUpgradeForced({
        applicationRegistrationId: application.applicationRegistrationId,
        workspaceId,
      }))
    ) {
      throw new ApplicationException(
        `Auto-upgrade cannot be disabled for application ${application.universalIdentifier} in its owner workspace ${workspaceId}`,
        ApplicationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`Auto-upgrade cannot be turned off in the workspace that owns this app.`,
        },
      );
    }

    return this.applicationService.update(id, {
      ...(isDefined(input.autoUpgrade)
        ? { autoUpgrade: input.autoUpgrade }
        : {}),
      workspaceId,
    });
  }

  @Mutation(() => Boolean)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_INSTALL_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async uninstallApplication(
    @ApplicationTargetArgs<UninstallApplicationInput>({
      kind: 'applicationUniversalIdentifier',
      idKey: 'universalIdentifier',
      requireApplicationRegistrationOwnership: false,
    })
    { universalIdentifier }: UninstallApplicationInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    await this.applicationUninstallRunnerService.uninstallApplication({
      universalIdentifier,
      workspaceId,
    });

    return true;
  }
}
