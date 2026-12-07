import {
  type ExecutionContext,
  UseFilters,
  UseGuards,
  UsePipes,
  createParamDecorator,
} from '@nestjs/common';
import { Args, Mutation, Parent, Query, ResolveField } from '@nestjs/graphql';
import { isString } from '@sniptt/guards';

import assert from 'assert';

import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey, FileFolder } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import {
  type WorkspaceAccentColor,
  type WorkspaceUiScale,
} from 'twenty-shared/workspace';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { ApplicationDTO } from 'src/engine/core-modules/application/dtos/application.dto';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { fromFlatApplicationToApplicationDto } from 'src/engine/core-modules/application/utils/from-flat-application-to-application-dto.util';
import { getCallingApplicationFromAuthContext } from 'src/engine/core-modules/application/utils/get-calling-application-from-auth-context.util';
import { getReadableApplications } from 'src/engine/core-modules/application/utils/get-readable-applications.util';
import { getScopedCallingApplication } from 'src/engine/core-modules/application/utils/get-scoped-calling-application.util';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { BillingEntitlementDTO } from 'src/engine/core-modules/billing/dtos/billing-entitlement.dto';
import { BillingCustomerEntity } from 'src/engine/core-modules/billing/entities/billing-customer.entity';
import { BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { BillingPortalWorkspaceService } from 'src/engine/core-modules/billing/services/billing-portal.workspace-service';
import { BillingService } from 'src/engine/core-modules/billing/services/billing.service';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { DomainValidRecords } from 'src/engine/core-modules/dns-manager/dtos/domain-valid-records';
import { DnsManagerService } from 'src/engine/core-modules/dns-manager/services/dns-manager.service';
import { CustomDomainManagerService } from 'src/engine/core-modules/domain/custom-domain-manager/services/custom-domain-manager.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { EnterprisePlanService } from 'src/engine/core-modules/enterprise/services/enterprise-plan.service';
import { FeatureFlagDTO } from 'src/engine/core-modules/feature-flag/dtos/feature-flag.dto';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { WorkspaceAiDataPolicyService } from 'src/engine/metadata-modules/ai/ai-models/services/workspace-ai-data-policy.service';
import { AiDataPolicyDTO } from 'src/engine/core-modules/workspace/dtos/ai-data-policy.dto';
import { ActivateWorkspaceInput } from 'src/engine/core-modules/workspace/dtos/activate-workspace-input';
import {
  type AuthProvidersDTO,
  PublicWorkspaceDataDTO,
  PublicWorkspaceDataSummaryDTO,
} from 'src/engine/core-modules/workspace/dtos/public-workspace-data.dto';
import { UpdateWorkspaceAllowedEmbeddingOriginsInput } from 'src/engine/core-modules/workspace/dtos/update-workspace-allowed-embedding-origins.input';
import { UpdateWorkspaceIframeMediaPermissionsInput } from 'src/engine/core-modules/workspace/dtos/update-workspace-iframe-media-permissions.input';
import { UpdateWorkspaceInput } from 'src/engine/core-modules/workspace/dtos/update-workspace-input';
import { WorkspaceUrlsDTO } from 'src/engine/core-modules/workspace/dtos/workspace-urls.dto';
import { WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { getAuthBypassProvidersByWorkspace } from 'src/engine/core-modules/workspace/utils/get-auth-bypass-providers-by-workspace.util';
import { getAuthProvidersByWorkspace } from 'src/engine/core-modules/workspace/utils/get-auth-providers-by-workspace.util';
import { workspaceGraphqlApiExceptionHandler } from 'src/engine/core-modules/workspace/utils/workspace-graphql-api-exception-handler.util';
import { resolveIsInternalImportEnabled } from 'src/engine/core-modules/workspace/utils/resolve-is-internal-import-enabled.util';
import { resolveWorkspaceAppearance } from 'src/engine/core-modules/workspace/utils/resolve-workspace-appearance.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  WorkspaceException,
  WorkspaceExceptionCode,
  WorkspaceNotFoundDefaultError,
} from 'src/engine/core-modules/workspace/workspace.exception';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { PublicEndpointGuard } from 'src/engine/guards/public-endpoint.guard';
import { WORKSPACE_ACTIVATION_STATUSES_WITHOUT_ROLES } from 'src/engine/guards/constants/workspace-activation-statuses-without-roles.constant';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';
import { RoleDTO } from 'src/engine/metadata-modules/role/dtos/role.dto';
import { RoleService } from 'src/engine/metadata-modules/role/role.service';
import { ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { getRequest } from 'src/utils/extract-request';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

const OriginHeader = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => {
    const request = getRequest(ctx);

    return request.headers['origin'];
  },
);

@MetadataResolver(() => WorkspaceEntity)
@UsePipes(ResolverValidationPipe)
@UseFilters(
  PreventNestToAutoLogGraphqlErrorsFilter,
  PermissionsGraphqlApiExceptionFilter,
  AuthGraphqlApiExceptionFilter,
)
export class WorkspaceResolver {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly fileUrlService: FileUrlService,
    private readonly billingSubscriptionService: BillingSubscriptionService,
    private readonly billingPortalWorkspaceService: BillingPortalWorkspaceService,
    private readonly billingService: BillingService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceAiDataPolicyService: WorkspaceAiDataPolicyService,
    private readonly roleService: RoleService,
    private readonly viewService: ViewService,
    private readonly dnsManagerService: DnsManagerService,
    private readonly customDomainManagerService: CustomDomainManagerService,
    private readonly applicationService: ApplicationService,
    private readonly enterprisePlanService: EnterprisePlanService,
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  @Query(() => WorkspaceEntity)
  @UseGuards(
    AccessPolicyGuard({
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
    }),
  )
  async currentWorkspace(@AuthWorkspace() { id }: WorkspaceEntity) {
    const workspace = await this.workspaceService.findOneWorkspaceById(id);

    assert(workspace, 'Workspace not found');

    return workspace;
  }

  @Mutation(() => WorkspaceEntity)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: true,
          playground: true,
          workspaceAgnostic: false,
        },
        apiKey: false,
        oauthClient: false,
        application: false,
      },
      requiredPermissionFlags: [],
    }),
  )
  async activateWorkspace(
    // ignored, kept only because removing it would break the schema
    @Args('data') _data: ActivateWorkspaceInput,
    @AuthUser() user: AuthContextUser,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    return await this.workspaceService.activateWorkspace(user, workspace);
  }

  @Mutation(() => WorkspaceEntity)
  @UseGuards(
    AccessPolicyGuard({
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
      requiredPermissionFlags: [],
    }),
    CustomPermissionGuard,
  )
  async updateWorkspace(
    @Args('data') data: UpdateWorkspaceInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthApplication({ allowUndefined: true })
    application: FlatApplication | undefined,
  ) {
    try {
      return await this.workspaceService.updateWorkspaceById({
        payload: {
          ...data,
          ...(isString(data.displayName)
            ? { displayName: data.displayName.trim() }
            : {}),
          ...(isString(data.customDomain)
            ? { customDomain: data.customDomain.trim().toLowerCase() }
            : {}),
          id: workspace.id,
        },
        userWorkspaceId,
        application,
      });
    } catch (error) {
      workspaceGraphqlApiExceptionHandler(error);
    }
  }

  @Mutation(() => WorkspaceEntity)
  @UseGuards(
    AccessPolicyGuard({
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
      requiredPermissionFlags: [PermissionFlagType.SECURITY],
    }),
  )
  async updateWorkspaceAllowedEmbeddingOrigins(
    @Args('data') data: UpdateWorkspaceAllowedEmbeddingOriginsInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    try {
      return await this.workspaceService.updateWorkspaceAllowedEmbeddingOrigins(
        workspace.id,
        data,
      );
    } catch (error) {
      workspaceGraphqlApiExceptionHandler(error);
    }
  }

  @Mutation(() => WorkspaceEntity)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: true,
          playground: false,
          workspaceAgnostic: false,
        },
        apiKey: false,
        oauthClient: false,
        application: false,
      },
      requiredPermissionFlags: [PermissionFlagType.SECURITY],
    }),
  )
  async updateWorkspaceIframeMediaPermissions(
    @Args('data') input: UpdateWorkspaceIframeMediaPermissionsInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    try {
      return await this.workspaceService.updateWorkspaceIframeMediaPermissions({
        workspaceId,
        input,
      });
    } catch (error) {
      workspaceGraphqlApiExceptionHandler(error);
    }
  }

  @ResolveField(() => [FeatureFlagDTO], { nullable: true })
  @UseGuards(NoPermissionGuard)
  async featureFlags(
    @Parent() workspace: WorkspaceEntity,
  ): Promise<FeatureFlagDTO[]> {
    const featureFlags = await this.featureFlagService.getWorkspaceFeatureFlags(
      workspace.id,
    );

    return featureFlags.filter((flag) =>
      Object.values(FeatureFlagKey).includes(flag.key),
    );
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  async isInternalImportEnabled(
    @Parent() workspace: WorkspaceEntity,
  ): Promise<boolean> {
    const isInternalImportColumnEnabled =
      await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_INTERNAL_IMPORT_COLUMN_ENABLED,
        workspace.id,
      );

    return resolveIsInternalImportEnabled({
      workspace,
      isInternalImportColumnEnabled,
    });
  }

  @ResolveField(() => AiDataPolicyDTO, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async aiDataPolicy(
    @Parent() workspace: WorkspaceEntity,
  ): Promise<AiDataPolicyDTO | null> {
    return this.workspaceAiDataPolicyService.findStoredAiDataPolicy(workspace);
  }

  @ResolveField(() => String)
  @UseGuards(NoPermissionGuard)
  accentColor(@Parent() workspace: WorkspaceEntity): WorkspaceAccentColor {
    return resolveWorkspaceAppearance(workspace).accentColor;
  }

  @ResolveField(() => String)
  @UseGuards(NoPermissionGuard)
  uiScale(@Parent() workspace: WorkspaceEntity): WorkspaceUiScale {
    return resolveWorkspaceAppearance(workspace).uiScale;
  }

  @Mutation(() => WorkspaceEntity)
  @UseGuards(
    AccessPolicyGuard({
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
      requiredPermissionFlags: [PermissionFlagType.WORKSPACE],
    }),
  )
  @AllowSuspendedWorkspace()
  async deleteCurrentWorkspace(@AuthWorkspace() { id }: WorkspaceEntity) {
    await this.workspaceService.assertWorkspaceDeletionKeepsServerAdminOrThrow(
      id,
    );
    await this.workspaceService.suspendWorkspace(id);
    return this.workspaceService.deleteWorkspace(id, true);
  }

  @ResolveField(() => [BillingSubscriptionEntity])
  @UseGuards(NoPermissionGuard)
  async billingSubscriptions(
    @Parent() workspace: WorkspaceEntity,
  ): Promise<BillingSubscriptionEntity[] | undefined> {
    if (!this.twentyConfigService.isBillingEnabled()) {
      return [];
    }

    try {
      return this.billingSubscriptionService.getBillingSubscriptions(
        workspace.id,
      );
    } catch (error) {
      workspaceGraphqlApiExceptionHandler(error);
    }
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async inviteHash(
    @Parent() workspace: WorkspaceEntity,
    @AuthApplication({ allowUndefined: true })
    application: FlatApplication | undefined,
    @AuthWorkspace({ allowUndefined: true })
    authWorkspace: WorkspaceEntity | undefined,
  ): Promise<string | null> {
    if (isDefined(getScopedCallingApplication(application))) {
      return null;
    }

    const canReadInviteHash =
      (isDefined(authWorkspace) &&
        WORKSPACE_ACTIVATION_STATUSES_WITHOUT_ROLES.includes(
          authWorkspace.activationStatus,
        )) ||
      (await this.settingPermissionsService.hasPermissionFlag({
        authContext: workspaceAuthContextStorage.getStore(),
        permissionFlag: PermissionFlagType.WORKSPACE_MEMBERS,
      }));

    return canReadInviteHash ? (workspace.inviteHash ?? null) : null;
  }

  @ResolveField(() => RoleDTO, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async defaultRole(
    @Parent() workspace: WorkspaceEntity,
  ): Promise<RoleDTO | null> {
    if (!workspace.defaultRoleId) {
      return null;
    }

    return this.roleService.getRoleById(workspace.defaultRoleId, workspace.id);
  }

  @ResolveField(() => ApplicationDTO, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async workspaceCustomApplication(
    @Parent() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ApplicationDTO | null> {
    try {
      const { workspaceCustomFlatApplication } =
        await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
          {
            workspace,
          },
        );

      const readableApplications = await this.getCallerReadableApplications({
        authContext,
        workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
      });

      if (
        readableApplications.type === 'own' &&
        readableApplications.applicationId !== workspaceCustomFlatApplication.id
      ) {
        return null;
      }

      return fromFlatApplicationToApplicationDto(
        workspaceCustomFlatApplication,
      );
    } catch {
      // TODO: remove this fallback, added while workspaces were being backfilled with a custom application
      return null;
    }
  }

  @ResolveField(() => [ApplicationDTO])
  @UseGuards(NoPermissionGuard)
  async installedApplications(
    @Parent() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ApplicationDTO[]> {
    const [flatApplications, readableApplications] = await Promise.all([
      this.applicationService.findManyInstalledFlatApplications(workspace.id),
      this.getCallerReadableApplications({
        authContext,
        workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
      }),
    ]);

    return flatApplications
      .filter(
        ({ id }) =>
          readableApplications.type === 'all' ||
          readableApplications.applicationId === id,
      )
      .map(fromFlatApplicationToApplicationDto);
  }

  private getCallerReadableApplications({
    authContext,
    workspaceCustomApplicationId,
  }: {
    authContext: WorkspaceAuthContext;
    workspaceCustomApplicationId: string;
  }) {
    return getReadableApplications({
      callingApplication: getCallingApplicationFromAuthContext(authContext),
      workspaceCustomApplicationId,
      hasApplicationsPermissionFlag: () =>
        this.settingPermissionsService.hasPermissionFlag({
          authContext,
          permissionFlag: PermissionFlagType.APPLICATIONS,
        }),
    });
  }

  @ResolveField(() => BillingSubscriptionEntity, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async currentBillingSubscription(
    @Parent() workspace: WorkspaceEntity,
  ): Promise<BillingSubscriptionEntity | undefined> {
    if (!this.twentyConfigService.isBillingEnabled()) {
      return;
    }

    return this.billingSubscriptionService.getCurrentBillingSubscription({
      workspaceId: workspace.id,
    });
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  async isTrialAvailable(
    @Parent() workspace: WorkspaceEntity,
    @AuthUser({ allowUndefined: true }) user: AuthContextUser | undefined,
  ): Promise<boolean> {
    if (
      !isDefined(user) ||
      (await this.billingService.hasWorkspaceAnySubscription(workspace.id))
    ) {
      return false;
    }

    return !(await this.billingPortalWorkspaceService.hasReachedTrialLimit({
      userId: user.id,
      userEmail: user.email,
      workspaceId: workspace.id,
    }));
  }

  @ResolveField(() => BillingCustomerEntity, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async billingCustomer(
    @Parent() workspace: WorkspaceEntity,
  ): Promise<BillingCustomerEntity | null> {
    if (!this.twentyConfigService.isBillingEnabled()) {
      return null;
    }

    return this.billingSubscriptionService.getBillingCustomer(workspace.id);
  }

  @ResolveField(() => Number)
  @UseGuards(NoPermissionGuard)
  async workspaceMembersCount(
    @Parent() workspace: WorkspaceEntity,
  ): Promise<number | undefined> {
    return await this.userWorkspaceService.getUserCount(workspace.id);
  }

  @ResolveField(() => String)
  @UseGuards(NoPermissionGuard)
  async logo(@Parent() workspace: WorkspaceEntity): Promise<string> {
    if (!isDefined(workspace.logoFileId)) {
      return '';
    }

    return this.fileUrlService.signFileByIdUrl({
      fileId: workspace.logoFileId,
      workspaceId: workspace.id,
      fileFolder: FileFolder.CorePicture,
    });
  }

  @ResolveField(() => [BillingEntitlementDTO])
  @UseGuards(NoPermissionGuard)
  billingEntitlements(@Parent() workspace: WorkspaceEntity) {
    return this.billingSubscriptionService.getWorkspaceEntitlements(
      workspace.id,
    );
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  hasValidSignedEnterpriseKey(): boolean {
    return this.enterprisePlanService.hasValidSignedEnterpriseKey();
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  hasValidEnterpriseValidityToken(): boolean {
    return this.enterprisePlanService.hasValidEnterpriseValidityToken();
  }

  @ResolveField(() => WorkspaceUrlsDTO)
  @UseGuards(NoPermissionGuard)
  workspaceUrls(@Parent() workspace: WorkspaceEntity) {
    return this.workspaceDomainsService.getWorkspaceUrls(workspace);
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  isGoogleAuthEnabled(@Parent() workspace: WorkspaceEntity) {
    return (
      workspace.isGoogleAuthEnabled &&
      this.twentyConfigService.get('AUTH_GOOGLE_ENABLED')
    );
  }

  @ResolveField(() => String)
  @UseGuards(NoPermissionGuard)
  workspaceCustomApplicationId(@Parent() workspace: WorkspaceEntity) {
    return workspace.workspaceCustomApplicationId;
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  isMicrosoftAuthEnabled(@Parent() workspace: WorkspaceEntity) {
    return (
      workspace.isMicrosoftAuthEnabled &&
      this.twentyConfigService.get('AUTH_MICROSOFT_ENABLED')
    );
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  isPasswordAuthEnabled(@Parent() workspace: WorkspaceEntity) {
    return (
      workspace.isPasswordAuthEnabled &&
      this.twentyConfigService.get('AUTH_PASSWORD_ENABLED')
    );
  }

  @ResolveField(() => [ViewDTO])
  @UseGuards(NoPermissionGuard)
  async views(@Parent() workspace: WorkspaceEntity): Promise<ViewDTO[]> {
    return this.viewService.findByWorkspaceId(workspace.id);
  }

  @Query(() => PublicWorkspaceDataDTO)
  @UseGuards(PublicEndpointGuard, NoPermissionGuard)
  @AllowSuspendedWorkspace()
  async getPublicWorkspaceDataByDomain(
    @OriginHeader() originHeader: string,
    @Args('origin', { nullable: true }) origin?: string,
  ): Promise<PublicWorkspaceDataDTO | undefined> {
    try {
      const systemEnabledProviders: AuthProvidersDTO = {
        google: this.twentyConfigService.get('AUTH_GOOGLE_ENABLED'),
        magicLink: false,
        password: this.twentyConfigService.get('AUTH_PASSWORD_ENABLED'),
        microsoft: this.twentyConfigService.get('AUTH_MICROSOFT_ENABLED'),
        sso: [],
      };

      if (!origin) {
        return {
          id: 'default-workspace',
          logo: '',
          displayName: 'Default Workspace',
          workspaceUrls: {
            subdomainUrl: originHeader,
            customUrl: originHeader,
          },
          authProviders: systemEnabledProviders,
        };
      }

      const workspace =
        await this.workspaceDomainsService.getWorkspaceByOriginOrDefaultWorkspace(
          origin,
        );

      assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

      let workspaceLogoWithToken = '';

      if (isDefined(workspace.logoFileId)) {
        workspaceLogoWithToken = await this.fileUrlService.signFileByIdUrl({
          fileId: workspace.logoFileId,
          workspaceId: workspace.id,
          fileFolder: FileFolder.CorePicture,
        });
      }

      const { accentColor, uiScale } = resolveWorkspaceAppearance(workspace);

      return {
        id: workspace.id,
        logo: workspaceLogoWithToken,
        displayName: workspace.displayName,
        accentColor,
        uiScale,
        workspaceUrls: this.workspaceDomainsService.getWorkspaceUrls(workspace),
        authProviders: getAuthProvidersByWorkspace({
          workspace,
          systemEnabledProviders,
        }),
        authBypassProviders: getAuthBypassProvidersByWorkspace({
          workspace,
          systemEnabledProviders,
        }),
      };
    } catch (err) {
      workspaceGraphqlApiExceptionHandler(err);
    }
  }

  @Query(() => PublicWorkspaceDataSummaryDTO)
  @UseGuards(PublicEndpointGuard, NoPermissionGuard)
  async getPublicWorkspaceDataById(
    @Args({
      name: 'id',
      type: () => UUIDScalarType,
      nullable: false,
    })
    id: string,
  ): Promise<PublicWorkspaceDataSummaryDTO | undefined> {
    try {
      const workspace = await this.workspaceService.findOneWorkspaceById(id);

      assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

      const logo = isDefined(workspace.logoFileId)
        ? await this.fileUrlService.signFileByIdUrl({
            fileId: workspace.logoFileId,
            workspaceId: workspace.id,
            fileFolder: FileFolder.CorePicture,
          })
        : (workspace.logo ?? '');

      return {
        id: workspace.id,
        logo,
        displayName: workspace.displayName,
      };
    } catch (err) {
      workspaceGraphqlApiExceptionHandler(err);
    }
  }

  @Mutation(() => DomainValidRecords, { nullable: true })
  @UseGuards(
    AccessPolicyGuard({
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
      requiredPermissionFlags: [PermissionFlagType.WORKSPACE],
    }),
  )
  async checkCustomDomainValidRecords(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<DomainValidRecords | undefined> {
    assertIsDefinedOrThrow(
      workspace.customDomain,
      new WorkspaceException(
        `Custom domain not found`,
        WorkspaceExceptionCode.CUSTOM_DOMAIN_NOT_FOUND,
      ),
    );

    const domainValidRecords = await this.dnsManagerService.refreshHostname(
      workspace.customDomain,
    );

    return this.customDomainManagerService.checkCustomDomainValidRecords(
      workspace,
      domainValidRecords,
    );
  }
}
