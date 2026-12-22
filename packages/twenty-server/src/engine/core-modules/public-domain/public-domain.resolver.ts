import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { PermissionFlagType } from 'twenty-shared/constants';

import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { DomainValidRecords } from 'src/engine/core-modules/custom-hostname/dtos/domain-valid-records';
import { CustomHostnameService } from 'src/engine/core-modules/custom-hostname/services/custom-hostname.service';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { CreatePublicDomainInput } from 'src/engine/core-modules/public-domain/dtos/create-public-domain.input';
import { PublicDomainDTO } from 'src/engine/core-modules/public-domain/dtos/public-domain.dto';
import { PublicDomainInput } from 'src/engine/core-modules/public-domain/dtos/public-domain.input';
import { SetApplicationPrimaryPublicDomainInput } from 'src/engine/core-modules/public-domain/dtos/set-application-primary-public-domain.input';
import { PublicDomainExceptionFilter } from 'src/engine/core-modules/public-domain/public-domain-exception-filter';
import { PublicDomainEntity } from 'src/engine/core-modules/public-domain/public-domain.entity';
import {
  PublicDomainException,
  PublicDomainExceptionCode,
} from 'src/engine/core-modules/public-domain/public-domain.exception';
import { PublicDomainService } from 'src/engine/core-modules/public-domain/public-domain.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ApplicationTargetArgs } from 'src/engine/decorators/auth/application-target-args.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ApplicationTargetGuard } from 'src/engine/guards/application-target.guard';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

const PUBLIC_DOMAIN_ACCESS_POLICY: AccessPolicy = {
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
  requiredPermissionFlags: [PermissionFlagType.WORKSPACE_MEMBERS],
};

const PUBLIC_DOMAIN_WRITE_ACCESS_POLICY: AccessPolicy = {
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
  requiredPermissionFlags: [PermissionFlagType.WORKSPACE_MEMBERS],
};

@UsePipes(ResolverValidationPipe)
@UseFilters(
  PublicDomainExceptionFilter,
  ApplicationExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
  AuthGraphqlApiExceptionFilter,
)
@MetadataResolver()
export class PublicDomainResolver {
  constructor(
    @InjectWorkspaceScopedRepository(PublicDomainEntity)
    private readonly publicDomainRepository: WorkspaceScopedRepository<PublicDomainEntity>,
    private readonly publicDomainService: PublicDomainService,
    private readonly customHostnameService: CustomHostnameService,
  ) {}

  @Query(() => [PublicDomainDTO])
  @UseGuards(AccessPolicyGuard(PUBLIC_DOMAIN_ACCESS_POLICY))
  async findManyPublicDomains(
    @AuthWorkspace() currentWorkspace: WorkspaceEntity,
  ): Promise<PublicDomainDTO[]> {
    return this.publicDomainRepository.find(currentWorkspace.id);
  }

  @Mutation(() => PublicDomainDTO)
  @UseGuards(
    AccessPolicyGuard(PUBLIC_DOMAIN_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async createPublicDomain(
    @ApplicationTargetArgs<CreatePublicDomainInput>({
      kind: 'applicationId',
      idKey: 'applicationId',
      requireApplicationRegistrationOwnership: false,
    })
    { domain, applicationId }: CreatePublicDomainInput,
    @AuthWorkspace() currentWorkspace: WorkspaceEntity,
  ): Promise<PublicDomainDTO> {
    return this.publicDomainService.createPublicDomain({
      domain,
      workspace: currentWorkspace,
      applicationId,
    });
  }

  @Mutation(() => PublicDomainDTO)
  @UseGuards(
    AccessPolicyGuard(PUBLIC_DOMAIN_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async setApplicationPrimaryPublicDomain(
    @ApplicationTargetArgs<SetApplicationPrimaryPublicDomainInput>({
      kind: 'applicationId',
      idKey: 'applicationId',
      requireApplicationRegistrationOwnership: false,
    })
    { applicationId, publicDomainId }: SetApplicationPrimaryPublicDomainInput,
    @AuthWorkspace() currentWorkspace: WorkspaceEntity,
  ): Promise<PublicDomainDTO> {
    return this.publicDomainService.setApplicationPrimaryPublicDomain({
      workspace: currentWorkspace,
      applicationId,
      publicDomainId,
    });
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(PUBLIC_DOMAIN_WRITE_ACCESS_POLICY))
  async deletePublicDomain(
    @Args() { domain }: PublicDomainInput,
    @AuthWorkspace() currentWorkspace: WorkspaceEntity,
  ): Promise<boolean> {
    await this.publicDomainService.deletePublicDomain({
      domain,
      workspace: currentWorkspace,
    });

    return true;
  }

  @Mutation(() => DomainValidRecords, { nullable: true })
  @UseGuards(AccessPolicyGuard(PUBLIC_DOMAIN_ACCESS_POLICY))
  async checkPublicDomainValidRecords(
    @Args() { domain }: PublicDomainInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<DomainValidRecords | undefined> {
    const publicDomain = await this.publicDomainRepository.findOne(
      workspace.id,
      { where: { domain } },
    );

    assertIsDefinedOrThrow(
      publicDomain,
      new PublicDomainException(
        `Public domain ${domain} not found`,
        PublicDomainExceptionCode.PUBLIC_DOMAIN_NOT_FOUND,
      ),
    );

    const domainValidRecords = await this.customHostnameService.refreshHostname(
      domain,
      {
        isPublicDomain: true,
      },
    );

    return this.publicDomainService.checkPublicDomainValidRecords(
      publicDomain,
      domainValidRecords,
    );
  }
}
