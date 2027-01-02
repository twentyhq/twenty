import { Inject, UseGuards, UseInterceptors, UseFilters } from '@nestjs/common';
import {
  Args,
  Info,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';

import { type GraphQLResolveInfo } from 'graphql';
import { type ApplicationCapability } from 'twenty-shared/application';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { type IframeMediaPermission } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { ApplicationTokenPairDTO } from 'src/engine/core-modules/application/application-oauth/dtos/application-token-pair.dto';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { IframeMediaPermissionDTO } from 'src/engine/core-modules/workspace/dtos/iframe-media-permission.dto';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { fromFlatFrontComponentToFrontComponentDto } from 'src/engine/metadata-modules/flat-front-component/utils/from-flat-front-component-to-front-component-dto.util';
import { CreateFrontComponentInput } from 'src/engine/metadata-modules/front-component/dtos/create-front-component.input';
import { FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';
import { UpdateFrontComponentInput } from 'src/engine/metadata-modules/front-component/dtos/update-front-component.input';
import {
  FrontComponentException,
  FrontComponentExceptionCode,
} from 'src/engine/metadata-modules/front-component/front-component.exception';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { FrontComponentApplicationVariablesService } from 'src/engine/metadata-modules/front-component/services/front-component-application-variables.service';
import { FrontComponentGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/front-component/interceptors/front-component-graphql-api-exception.interceptor';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { FRONT_COMPONENT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/front-component/constants/front-component-read-access-policy.constant';
import { FRONT_COMPONENT_USER_SESSION_ACCESS_POLICY } from 'src/engine/metadata-modules/front-component/constants/front-component-user-session-access-policy.constant';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { getGraphqlFieldSelections } from 'src/engine/api/graphql/workspace-resolver-builder/utils/get-graphql-field-selections.util';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

const FRONT_COMPONENT_WRITE_AUTH_PRINCIPALS: AccessPolicy['authPrincipals'] = {
  userSession: {
    standard: true,
    impersonated: true,
    playground: true,
    workspaceAgnostic: false,
  },
  apiKey: true,
  oauthClient: true,
  application: false,
};

const FRONT_COMPONENT_CREATE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: FRONT_COMPONENT_WRITE_AUTH_PRINCIPALS,
  requiredPermissionFlags: [ItemPermissionFlag.FRONT_COMPONENT_CREATE],
};

const FRONT_COMPONENT_UPDATE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: FRONT_COMPONENT_WRITE_AUTH_PRINCIPALS,
  requiredPermissionFlags: [ItemPermissionFlag.FRONT_COMPONENT_UPDATE],
};

const FRONT_COMPONENT_DELETE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: FRONT_COMPONENT_WRITE_AUTH_PRINCIPALS,
  requiredPermissionFlags: [ItemPermissionFlag.FRONT_COMPONENT_DELETE],
};

@UseInterceptors(
  WorkspaceMigrationGraphqlApiExceptionInterceptor,
  FrontComponentGraphqlApiExceptionInterceptor,
)
@MetadataResolver(() => FrontComponentDTO)
@UseFilters(AuthGraphqlApiExceptionFilter)
export class FrontComponentResolver {
  constructor(
    @Inject(FrontComponentService)
    private readonly frontComponentService: FrontComponentService,
    @Inject(ApplicationTokenService)
    private readonly applicationTokenService: ApplicationTokenService,
    private readonly frontComponentApplicationVariablesService: FrontComponentApplicationVariablesService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {}

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async frontComponentSharedDependenciesChecksum(
    @Parent() frontComponent: FrontComponentDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string | null> {
    const flatApplication = await this.findFlatApplication({
      applicationId: frontComponent.applicationId,
      workspaceId: workspace.id,
    });

    return flatApplication?.frontComponentSharedDependenciesChecksum ?? null;
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async applicationFunctionsBaseUrl(
    @Parent() frontComponent: FrontComponentDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string | null> {
    const flatApplication = await this.findFlatApplication({
      applicationId: frontComponent.applicationId,
      workspaceId: workspace.id,
    });

    if (!isDefined(flatApplication)) {
      return null;
    }

    const functionsBaseUrl =
      await this.workspaceDomainsService.buildApplicationFunctionsBaseUrl({
        workspace,
        flatApplication,
      });

    return functionsBaseUrl ?? null;
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async applicationName(
    @Parent() frontComponent: FrontComponentDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string | undefined> {
    const flatApplication = await this.findFlatApplication({
      applicationId: frontComponent.applicationId,
      workspaceId: workspace.id,
    });

    return flatApplication?.name;
  }

  @ResolveField(() => [String], { nullable: true })
  @UseGuards(NoPermissionGuard)
  async applicationGrantedCapabilities(
    @Parent() frontComponent: FrontComponentDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<ApplicationCapability[]> {
    const flatApplication = await this.findFlatApplication({
      applicationId: frontComponent.applicationId,
      workspaceId: workspace.id,
    });

    return flatApplication?.grantedCapabilities ?? [];
  }

  @ResolveField(() => [IframeMediaPermissionDTO], { nullable: true })
  @UseGuards(NoPermissionGuard)
  async applicationGrantedIframeMediaPermissions(
    @Parent() frontComponent: FrontComponentDTO,
    @AuthWorkspace()
    { id: workspaceId, workspaceCustomApplicationId }: WorkspaceEntity,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<IframeMediaPermission[]> {
    const application =
      await this.applicationService.findReadableInstalledFlatApplication({
        applicationId: frontComponent.applicationId,
        workspaceId,
        workspaceCustomApplicationId,
        callingApplication,
      });

    return application?.grantedIframeMediaPermissions ?? [];
  }

  @Query(() => [FrontComponentDTO])
  @UseGuards(AccessPolicyGuard(FRONT_COMPONENT_READ_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async frontComponents(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<FrontComponentDTO[]> {
    return this.applicationAccessService.filterReachable({
      items: await this.frontComponentService.findAll(workspace.id),
      authContext,
      callingApplication,
      operation: 'read',
    });
  }

  @Query(() => FrontComponentDTO, { nullable: true })
  @UseGuards(AccessPolicyGuard(FRONT_COMPONENT_USER_SESSION_ACCESS_POLICY))
  async frontComponent(
    @Args('id', { type: () => UUIDScalarType }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: AuthContextUser,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthContext() authContext: WorkspaceAuthContext,
    @Info() info: GraphQLResolveInfo,
  ): Promise<FrontComponentDTO | null> {
    const dto = await this.frontComponentService.findById(id, workspace.id);

    if (
      !isDefined(dto) ||
      !(await this.applicationAccessService.isReachable({
        applicationId: dto.applicationId,
        authContext,
        callingApplication: undefined,
        operation: 'read',
      }))
    ) {
      return null;
    }

    const selectedFieldNames = getGraphqlFieldSelections(info).map(
      ({ fieldName }) => fieldName,
    );

    const [applicationTokenPair, applicationVariables] = await Promise.all([
      selectedFieldNames.includes('applicationTokenPair')
        ? this.applicationTokenService.generateApplicationTokenPair({
            applicationId: dto.applicationId,
            workspaceId: workspace.id,
            userWorkspaceId,
            userId: user.id,
          })
        : undefined,
      selectedFieldNames.includes('applicationVariables')
        ? this.frontComponentApplicationVariablesService.getPublicApplicationVariables(
            {
              workspaceId: workspace.id,
              applicationId: dto.applicationId,
              userWorkspaceId,
            },
          )
        : undefined,
    ]);

    return {
      ...dto,
      applicationTokenPair,
      applicationVariables,
    };
  }

  @Mutation(() => ApplicationTokenPairDTO)
  @UseGuards(AccessPolicyGuard(FRONT_COMPONENT_USER_SESSION_ACCESS_POLICY))
  @UseFilters(ApplicationExceptionFilter)
  async generateFrontComponentApplicationTokenPair(
    @Args('applicationId', { type: () => UUIDScalarType })
    applicationId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: AuthContextUser,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ApplicationTokenPairDTO> {
    await this.applicationAccessService.assertApplicationsAreReachableOrThrow({
      applicationIds: [applicationId],
      authContext,
      callingApplication: undefined,
      operation: 'read',
    });

    return this.applicationTokenService.generateApplicationTokenPair({
      applicationId,
      workspaceId: workspace.id,
      userWorkspaceId,
      userId: user.id,
    });
  }

  @Mutation(() => FrontComponentDTO)
  @UseGuards(AccessPolicyGuard(FRONT_COMPONENT_CREATE_ACCESS_POLICY))
  async createFrontComponent(
    @Args('input') input: CreateFrontComponentInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<FrontComponentDTO> {
    await this.applicationAccessService.assertApplicationsAreReachableOrThrow({
      applicationIds: [workspace.workspaceCustomApplicationId],
      authContext,
      callingApplication: undefined,
      operation: 'read',
    });

    const flatFrontComponent = await this.frontComponentService.createOne({
      input,
      workspaceId: workspace.id,
    });

    return fromFlatFrontComponentToFrontComponentDto(flatFrontComponent);
  }

  @Mutation(() => FrontComponentDTO)
  @UseGuards(AccessPolicyGuard(FRONT_COMPONENT_UPDATE_ACCESS_POLICY))
  async updateFrontComponent(
    @Args('input') input: UpdateFrontComponentInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<FrontComponentDTO> {
    await this.assertIsReachableOrThrow({ id: input.id, authContext });

    const flatFrontComponent = await this.frontComponentService.updateOne({
      id: input.id,
      update: input.update,
      workspaceId: workspace.id,
    });

    return fromFlatFrontComponentToFrontComponentDto(flatFrontComponent);
  }

  @Mutation(() => FrontComponentDTO)
  @UseGuards(AccessPolicyGuard(FRONT_COMPONENT_DELETE_ACCESS_POLICY))
  async deleteFrontComponent(
    @Args('id', { type: () => UUIDScalarType }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<FrontComponentDTO> {
    await this.assertIsReachableOrThrow({ id, authContext });

    const flatFrontComponent = await this.frontComponentService.destroyOne({
      id,
      workspaceId: workspace.id,
    });

    return fromFlatFrontComponentToFrontComponentDto(flatFrontComponent);
  }

  private async findFlatApplication({
    applicationId,
    workspaceId,
  }: {
    applicationId: string;
    workspaceId: string;
  }): Promise<FlatApplication | undefined> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    return flatApplicationMaps.byId[applicationId];
  }

  // Reads hide these components, so writes report them as missing too
  private async assertIsReachableOrThrow({
    id,
    authContext,
  }: {
    id: string;
    authContext: WorkspaceAuthContext;
  }): Promise<void> {
    const frontComponent = await this.frontComponentService.findById(
      id,
      authContext.workspace.id,
    );

    if (
      isDefined(frontComponent) &&
      !(await this.applicationAccessService.isReachable({
        applicationId: frontComponent.applicationId,
        authContext,
        callingApplication: undefined,
        operation: 'read',
      }))
    ) {
      throw new FrontComponentException(
        'Front component not found',
        FrontComponentExceptionCode.FRONT_COMPONENT_NOT_FOUND,
      );
    }
  }
}
