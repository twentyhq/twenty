import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import bytes from 'bytes';
import GraphQLUpload from 'graphql-upload/GraphQLUpload.mjs';
import { PermissionFlagType } from 'twenty-shared/constants';

import type { FileUpload } from 'graphql-upload/processRequest.mjs';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { settings } from 'src/engine/constants/settings';
import { ApplicationDevelopmentService } from 'src/engine/core-modules/application/application-development/application-development.service';
import { ApplicationFileUploadService } from 'src/engine/core-modules/application/application-development/application-file-upload.service';
import { ApplicationFileDTO } from 'src/engine/core-modules/application/application-development/dtos/application-file.dto';
import { ApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/application.input';
import { CompleteApplicationFileUploadsResultDTO } from 'src/engine/core-modules/application/application-development/dtos/complete-application-file-uploads-result.dto';
import { CompleteApplicationFileUploadsInput } from 'src/engine/core-modules/application/application-development/dtos/complete-application-file-uploads.input';
import { CreateApplicationFileUploadsResultDTO } from 'src/engine/core-modules/application/application-development/dtos/create-application-file-uploads-result.dto';
import { CreateApplicationFileUploadsInput } from 'src/engine/core-modules/application/application-development/dtos/create-application-file-uploads.input';
import { CreateDevelopmentApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/create-development-application.input';
import { DevelopmentApplicationDTO } from 'src/engine/core-modules/application/application-development/dtos/development-application.dto';
import { ApplyApplicationJobStatusDTO } from 'src/engine/core-modules/application/application-development/dtos/apply-application-job-status.dto';
import { TriggerApplyApplicationResultDTO } from 'src/engine/core-modules/application/application-development/dtos/trigger-apply-application-result.dto';
import { TriggerApplyApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/trigger-apply-application.input';
import { ApplicationApplyJobService } from 'src/engine/core-modules/application/application-development/services/application-apply-job.service';
import { FindInstalledApplicationChangesInput } from 'src/engine/core-modules/application/application-development/dtos/find-installed-application-changes.input';
import { InstalledApplicationChangeDTO } from 'src/engine/core-modules/application/application-development/dtos/installed-application-change.dto';
import { UploadApplicationFileInput } from 'src/engine/core-modules/application/application-development/dtos/upload-application-file.input';
import { WorkspaceMigrationDTO } from 'src/engine/core-modules/application/application-development/dtos/workspace-migration.dto';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { FileDTO } from 'src/engine/core-modules/file/dtos/file.dto';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ApplicationTargetArg } from 'src/engine/decorators/auth/application-target-arg.decorator';
import { ApplicationTargetArgs } from 'src/engine/decorators/auth/application-target-args.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { streamToBuffer } from 'src/utils/stream-to-buffer';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ApplicationTargetGuard } from 'src/engine/guards/application-target.guard';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

const APPLICATION_DEVELOPMENT_WRITE_ACCESS_POLICY: AccessPolicy = {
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

const APPLICATION_FILE_UPLOAD_ACCESS_POLICY: AccessPolicy = {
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
  requiredPermissionFlags: [
    PermissionFlagType.APPLICATIONS,
    PermissionFlagType.UPLOAD_FILE,
  ],
};

@UsePipes(ResolverValidationPipe)
@MetadataResolver()
@UseInterceptors(WorkspaceMigrationGraphqlApiExceptionInterceptor)
@UseFilters(ApplicationExceptionFilter, AuthGraphqlApiExceptionFilter)
export class ApplicationDevelopmentResolver {
  constructor(
    private readonly applicationDevelopmentService: ApplicationDevelopmentService,
    private readonly applicationFileUploadService: ApplicationFileUploadService,
    private readonly applicationApplyJobService: ApplicationApplyJobService,
  ) {}

  @Mutation(() => DevelopmentApplicationDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_DEVELOPMENT_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async createDevelopmentApplication(
    @ApplicationTargetArgs<CreateDevelopmentApplicationInput>({
      kind: 'applicationUniversalIdentifier',
      idKey: 'universalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    { universalIdentifier, name }: CreateDevelopmentApplicationInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<DevelopmentApplicationDTO> {
    return this.applicationDevelopmentService.createDevelopmentApplication({
      universalIdentifier,
      name,
      workspaceId,
    });
  }

  @Mutation(() => WorkspaceMigrationDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_DEVELOPMENT_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async syncApplication(
    @ApplicationTargetArgs<ApplicationInput>({
      kind: 'applicationUniversalIdentifier',
      idKey: 'manifest.application.universalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    { manifest, dryRun, inferDeletionFromMissingEntities }: ApplicationInput,
    @AuthWorkspace()
    { id: workspaceId, workspaceCustomApplicationId }: WorkspaceEntity,
  ): Promise<WorkspaceMigrationDTO> {
    return this.applicationDevelopmentService.syncApplication({
      manifest,
      dryRun,
      inferDeletionFromMissingEntities,
      workspaceId,
      workspaceCustomApplicationId,
    });
  }

  @Query(() => [InstalledApplicationChangeDTO])
  @UseGuards(
    AccessPolicyGuard(APPLICATION_DEVELOPMENT_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async findInstalledApplicationChanges(
    @ApplicationTargetArgs<FindInstalledApplicationChangesInput>({
      kind: 'applicationUniversalIdentifier',
      idKey: 'universalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    {
      universalIdentifier,
      installedApplications,
      inferDeletionFromMissingEntities,
      manifest,
    }: FindInstalledApplicationChangesInput,
    @AuthWorkspace()
    { id: workspaceId, workspaceCustomApplicationId }: WorkspaceEntity,
  ): Promise<InstalledApplicationChangeDTO[]> {
    return this.applicationDevelopmentService.findInstalledApplicationChanges({
      universalIdentifier,
      installedApplications,
      inferDeletionFromMissingEntities,
      manifest,
      workspaceId,
      workspaceCustomApplicationId,
    });
  }

  @Mutation(() => TriggerApplyApplicationResultDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_DEVELOPMENT_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async triggerApplyApplication(
    @ApplicationTargetArgs<TriggerApplyApplicationInput>({
      kind: 'applicationUniversalIdentifier',
      idKey: 'manifest.application.universalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    input: TriggerApplyApplicationInput,
    @AuthWorkspace()
    { id: workspaceId, workspaceCustomApplicationId }: WorkspaceEntity,
  ): Promise<TriggerApplyApplicationResultDTO> {
    return this.applicationApplyJobService.triggerApplyApplication({
      ...input,
      workspaceId,
      workspaceCustomApplicationId,
    });
  }

  @Query(() => ApplyApplicationJobStatusDTO, { nullable: true })
  @UseGuards(
    AccessPolicyGuard(APPLICATION_DEVELOPMENT_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async findApplyApplicationJobStatus(
    @ApplicationTargetArg('universalIdentifier', {
      kind: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    universalIdentifier: string,
    @Args('jobId', { type: () => String }) jobId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<ApplyApplicationJobStatusDTO | null> {
    return this.applicationApplyJobService.findApplyApplicationJobStatus({
      universalIdentifier,
      jobId,
      workspaceId,
    });
  }

  @Mutation(() => FileDTO, {
    deprecationReason:
      'Use createApplicationFileUploads and completeApplicationFileUploads, which send the files straight to file storage.',
  })
  @UseGuards(
    AccessPolicyGuard(APPLICATION_FILE_UPLOAD_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async uploadApplicationFile(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @Args({ name: 'file', type: () => GraphQLUpload })
    { createReadStream }: FileUpload,
    @ApplicationTargetArgs<UploadApplicationFileInput>({
      kind: 'applicationUniversalIdentifier',
      idKey: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    {
      applicationUniversalIdentifier,
      fileFolder,
      filePath,
    }: UploadApplicationFileInput,
  ): Promise<FileDTO> {
    return this.applicationDevelopmentService.uploadApplicationFile({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder,
      filePath,
      getFileBuffer: () =>
        streamToBuffer(
          createReadStream(),
          bytes(settings.storage.maxMultipartFileSize) ?? undefined,
        ),
    });
  }

  @Query(() => [ApplicationFileDTO])
  @UseGuards(
    AccessPolicyGuard(APPLICATION_FILE_UPLOAD_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async findApplicationFiles(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @ApplicationTargetArg('applicationUniversalIdentifier', {
      kind: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    applicationUniversalIdentifier: string,
  ): Promise<ApplicationFileDTO[]> {
    return this.applicationFileUploadService.findApplicationFiles({
      workspaceId,
      applicationUniversalIdentifier,
    });
  }

  @Mutation(() => CreateApplicationFileUploadsResultDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_FILE_UPLOAD_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async createApplicationFileUploads(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @ApplicationTargetArgs<CreateApplicationFileUploadsInput>({
      kind: 'applicationUniversalIdentifier',
      idKey: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    {
      applicationUniversalIdentifier,
      files,
    }: CreateApplicationFileUploadsInput,
  ): Promise<CreateApplicationFileUploadsResultDTO> {
    return this.applicationFileUploadService.createApplicationFileUploads({
      workspaceId,
      applicationUniversalIdentifier,
      files,
    });
  }

  @Mutation(() => CompleteApplicationFileUploadsResultDTO)
  @UseGuards(
    AccessPolicyGuard(APPLICATION_FILE_UPLOAD_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async completeApplicationFileUploads(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @ApplicationTargetArgs<CompleteApplicationFileUploadsInput>({
      kind: 'applicationUniversalIdentifier',
      idKey: 'applicationUniversalIdentifier',
      requireApplicationRegistrationOwnership: true,
    })
    {
      applicationUniversalIdentifier,
      fileIds,
    }: CompleteApplicationFileUploadsInput,
  ): Promise<CompleteApplicationFileUploadsResultDTO> {
    return this.applicationFileUploadService.completeApplicationFileUploads({
      workspaceId,
      applicationUniversalIdentifier,
      fileIds,
    });
  }
}
