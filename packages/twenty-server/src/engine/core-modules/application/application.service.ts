import { WORKSPACE_CUSTOM_APPLICATION_DEPENDENCIES_DIRECTORY_NAME } from 'src/engine/core-modules/application/application-package/constants/workspace-custom-application-dependencies-directory-name';
import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { FileFolder, type IframeMediaPermission } from 'twenty-shared/types';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import {
  type DataSource,
  type FindOptionsWhere,
  IsNull,
  Not,
  type QueryRunner,
  type Repository,
  type EntityManager,
} from 'typeorm';
import { v4 } from 'uuid';

import { computeApplicationPackageChecksums } from 'src/engine/core-modules/application/application-package/utils/compute-application-package-checksums.util';
import { getDefaultApplicationPackageFields } from 'src/engine/core-modules/application/application-package/utils/get-default-application-package-fields.util';
import { getDefaultApplicationPackageFieldsForApplication } from 'src/engine/core-modules/application/application-package/utils/get-default-application-package-fields-for-application.util';
import { parseAvailablePackagesFromPackageJsonAndYarnLock } from 'src/engine/core-modules/application/application-package/utils/parse-available-packages-from-package-json-and-yarn-lock.util';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationVariableEntity } from 'src/engine/core-modules/application/application-variable/application-variable.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationLookupService } from 'src/engine/core-modules/application/application-lookup/application-lookup.service';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { WORKSPACE_CUSTOM_APPLICATION_NAME } from 'src/engine/core-modules/application/constants/workspace-custom-application.constant';
import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { APPLICATION_INSTALLATION_CHANGED_EVENT } from 'src/engine/core-modules/application/constants/application-installation-changed.constant';
import { type ApplicationInstallationChangedEvent } from 'src/engine/core-modules/application/types/application-installation-changed.type';
import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { buildApplicationIframeMediaPermissionGrantQuery } from 'src/engine/core-modules/application/utils/build-application-iframe-media-permission-grant-query.util';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { CommandMenuItemEntity } from 'src/engine/metadata-modules/command-menu-item/entities/command-menu-item.entity';
import { ALL_FLAT_ENTITY_MAPS_PROPERTIES } from 'src/engine/metadata-modules/flat-entity/constant/all-flat-entity-maps-properties.constant';
import { FrontComponentEntity } from 'src/engine/metadata-modules/front-component/entities/front-component.entity';
import { LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { SettingsMenuItemEntity } from 'src/engine/metadata-modules/settings-menu-item/entities/settings-menu-item.entity';
import { serializeApplicationForBroadcast } from 'src/engine/core-modules/application/utils/serialize-application-for-broadcast.util';
import { WorkspaceEventBroadcaster } from 'src/engine/subscriptions/workspace-event-broadcaster/workspace-event-broadcaster.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { type CallingApplicationScope } from 'src/engine/core-modules/application/types/calling-application-scope.type';
import { getCallingApplicationFromAuthContext } from 'src/engine/core-modules/application/utils/get-calling-application-from-auth-context.util';
import { getCallingApplicationScope } from 'src/engine/core-modules/application/utils/get-calling-application-scope.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationRegistrationLookupService } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.service';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class ApplicationService {
  private readonly logger = new Logger(ApplicationService.name);

  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    @InjectRepository(ApplicationRegistrationEntity)
    private readonly applicationRegistrationRepository: Repository<ApplicationRegistrationEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly fileStorageService: FileStorageService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectWorkspaceScopedRepository(LogicFunctionEntity)
    private readonly logicFunctionRepository: WorkspaceScopedRepository<LogicFunctionEntity>,
    @InjectWorkspaceScopedRepository(AgentEntity)
    private readonly agentRepository: WorkspaceScopedRepository<AgentEntity>,
    @InjectWorkspaceScopedRepository(FrontComponentEntity)
    private readonly frontComponentRepository: WorkspaceScopedRepository<FrontComponentEntity>,
    @InjectWorkspaceScopedRepository(CommandMenuItemEntity)
    private readonly commandMenuItemRepository: WorkspaceScopedRepository<CommandMenuItemEntity>,
    @InjectWorkspaceScopedRepository(SettingsMenuItemEntity)
    private readonly settingsMenuItemRepository: WorkspaceScopedRepository<SettingsMenuItemEntity>,
    @InjectWorkspaceScopedRepository(ObjectMetadataEntity)
    private readonly objectMetadataRepository: WorkspaceScopedRepository<ObjectMetadataEntity>,
    @InjectWorkspaceScopedRepository(ApplicationVariableEntity)
    private readonly applicationVariableRepository: WorkspaceScopedRepository<ApplicationVariableEntity>,
    private readonly workspaceEventBroadcaster: WorkspaceEventBroadcaster,
    private readonly applicationLookupService: ApplicationLookupService,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly applicationRegistrationLookupService: ApplicationRegistrationLookupService,
  ) {}

  async findWorkspaceTwentyStandardAndCustomApplicationOrThrow({
    workspace: workspaceInput,
    workspaceId,
  }:
    | {
        workspaceId: string;
        workspace?: never;
      }
    | {
        workspace: Pick<WorkspaceEntity, 'id' | 'workspaceCustomApplicationId'>;
        workspaceId?: never;
      }) {
    const workspace = isDefined(workspaceInput)
      ? workspaceInput
      : await this.workspaceRepository.findOne({
          select: ['id', 'workspaceCustomApplicationId'],
          where: {
            id: workspaceId,
          },
          withDeleted: true,
        });

    if (!isDefined(workspace)) {
      throw new ApplicationException(
        `Could not find workspace ${workspaceId}`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspace.id, [
        'flatApplicationMaps',
      ]);

    const twentyStandardApplicationId =
      flatApplicationMaps.idByUniversalIdentifier[
        TWENTY_STANDARD_APPLICATION.universalIdentifier
      ];

    if (!isDefined(twentyStandardApplicationId)) {
      throw new ApplicationException(
        `Could not find workspace Standard applicationId in cache ${workspaceId}`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    const twentyStandardFlatApplication =
      flatApplicationMaps.byId[twentyStandardApplicationId];
    const workspaceCustomFlatApplication =
      flatApplicationMaps.byId[workspace.workspaceCustomApplicationId];

    if (
      !isDefined(twentyStandardFlatApplication) ||
      !isDefined(workspaceCustomFlatApplication)
    ) {
      throw new ApplicationException(
        `Could not find workspace custom and standard applications ${workspace.id}`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    return {
      twentyStandardFlatApplication,
      workspaceCustomFlatApplication,
    };
  }

  async findManyApplications(
    workspaceId: string,
  ): Promise<ApplicationEntity[]> {
    return this.applicationRepository.find(workspaceId, {
      relations: ['applicationRegistration'],
    });
  }

  async findInstalledFlatApplication({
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

    return findActiveFlatApplicationById(flatApplicationMaps, applicationId);
  }

  async findInstalledFlatApplicationOrThrow({
    applicationId,
    workspaceId,
  }: {
    applicationId: string;
    workspaceId: string;
  }): Promise<FlatApplication> {
    const flatApplication = await this.findInstalledFlatApplication({
      applicationId,
      workspaceId,
    });

    if (!isDefined(flatApplication)) {
      throw new ApplicationException(
        `Application with id ${applicationId} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    return flatApplication;
  }

  async resolveWorkspaceApplicationTargetOrThrow({
    applicationId,
    authContext,
  }: {
    applicationId: string | undefined;
    authContext: WorkspaceAuthContext;
  }): Promise<FlatApplication | undefined> {
    if (!isDefined(applicationId)) {
      return undefined;
    }

    const callingApplication =
      getCallingApplicationFromAuthContext(authContext);

    if (
      isDefined(callingApplication) &&
      !isOAuthOnlyApplication(callingApplication) &&
      callingApplication.id !== applicationId
    ) {
      throw new ApplicationException(
        'An application token can only target its own application',
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    const { id: workspaceId, workspaceCustomApplicationId } =
      authContext.workspace;
    const flatApplication = await this.findInstalledFlatApplicationOrThrow({
      applicationId,
      workspaceId,
    });

    if (flatApplication.id === workspaceCustomApplicationId) {
      return flatApplication;
    }

    if (
      flatApplication.sourceType !== ApplicationRegistrationSourceType.LOCAL ||
      !isDefined(flatApplication.applicationRegistrationId)
    ) {
      throw new ApplicationException(
        'Only a workspace application can be edited',
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    await this.applicationRegistrationLookupService.findOneByIdOwnedByWorkspaceOrThrow(
      {
        applicationRegistrationId: flatApplication.applicationRegistrationId,
        workspaceId,
      },
    );

    return flatApplication;
  }

  async findManyInstalledFlatApplicationsVisibleToCaller(
    authContext: WorkspaceAuthContext,
  ): Promise<FlatApplication[]> {
    const [flatApplications, visibleApplications] = await Promise.all([
      this.findManyInstalledFlatApplications(authContext.workspace.id),
      this.getApplicationsVisibleToCaller(authContext),
    ]);

    return flatApplications.filter(
      ({ id }) =>
        visibleApplications.type === 'all' ||
        visibleApplications.applicationId === id,
    );
  }

  async isApplicationVisibleToCaller({
    authContext,
    applicationId,
  }: {
    authContext: WorkspaceAuthContext;
    applicationId: string;
  }): Promise<boolean> {
    const visibleApplications =
      await this.getApplicationsVisibleToCaller(authContext);

    return (
      visibleApplications.type === 'all' ||
      visibleApplications.applicationId === applicationId
    );
  }

  private async getApplicationsVisibleToCaller(
    authContext: WorkspaceAuthContext,
  ): Promise<CallingApplicationScope> {
    const callingApplicationScope = getCallingApplicationScope({
      callingApplication: getCallingApplicationFromAuthContext(authContext),
      operation: 'read',
      workspaceCustomApplicationId:
        authContext.workspace.workspaceCustomApplicationId,
    });

    if (
      callingApplicationScope.type === 'all' ||
      (await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.APPLICATIONS,
      }))
    ) {
      return { type: 'all' };
    }

    return callingApplicationScope;
  }

  async findReadableInstalledFlatApplication({
    applicationId,
    workspaceId,
    workspaceCustomApplicationId,
    callingApplication,
  }: {
    applicationId: string;
    workspaceId: string;
    workspaceCustomApplicationId: string;
    callingApplication: ApplicationCallerOperation['callingApplication'];
  }): Promise<FlatApplication | undefined> {
    if (
      !isApplicationInCallingApplicationScope({
        applicationId,
        callingApplication,
        operation: 'read',
        workspaceCustomApplicationId,
      })
    ) {
      return undefined;
    }

    return this.findInstalledFlatApplication({ applicationId, workspaceId });
  }

  async findManyInstalledFlatApplications(
    workspaceId: string,
  ): Promise<FlatApplication[]> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    return Object.values(flatApplicationMaps.byId).filter(
      (flatApplication): flatApplication is FlatApplication =>
        isDefined(flatApplication) && !isDefined(flatApplication.deletedAt),
    );
  }

  async findOneApplication({
    id,
    universalIdentifier,
    workspaceId,
  }: {
    id?: string;
    universalIdentifier?: string;
    workspaceId: string;
  }): Promise<ApplicationEntity | null> {
    if (!isDefined(id) && !isDefined(universalIdentifier)) {
      throw new ApplicationException(
        `Either id or universalIdentifier must be provided to find application.`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    return this.applicationRepository.findOne(workspaceId, {
      where: isDefined(id) ? { id } : { universalIdentifier },
      relations: ['applicationRegistration'],
    });
  }

  async findOneApplicationOrThrow({
    id,
    universalIdentifier,
    workspaceId,
  }: {
    id?: string;
    universalIdentifier?: string;
    workspaceId: string;
  }): Promise<ApplicationEntity> {
    const application = await this.findOneApplication({
      id,
      universalIdentifier,
      workspaceId,
    });

    if (!isDefined(application)) {
      throw new ApplicationException(
        `Application with id ${id} or universalIdentifier ${universalIdentifier} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    return application;
  }

  async findOneApplicationWithRelations({
    id,
    universalIdentifier,
    workspaceId,
  }: {
    id?: string;
    universalIdentifier?: string;
    workspaceId: string;
  }): Promise<ApplicationEntity | null> {
    const application = await this.findOneApplication({
      id,
      universalIdentifier,
      workspaceId,
    });

    if (!isDefined(application)) {
      return null;
    }

    const [
      logicFunctions,
      agents,
      frontComponents,
      commandMenuItems,
      settingsMenuItems,
      objects,
      applicationVariables,
    ] = await Promise.all([
      this.logicFunctionRepository.find(workspaceId, {
        where: { applicationId: application.id },
      }),
      this.agentRepository.find(workspaceId, {
        where: { applicationId: application.id },
      }),
      this.frontComponentRepository.find(workspaceId, {
        where: { applicationId: application.id },
      }),
      this.commandMenuItemRepository.find(workspaceId, {
        where: { applicationId: application.id },
      }),
      this.settingsMenuItemRepository.find(workspaceId, {
        where: { applicationId: application.id },
      }),
      this.objectMetadataRepository.find(workspaceId, {
        where: { applicationId: application.id },
      }),
      this.applicationVariableRepository.find(workspaceId, {
        where: { applicationId: application.id },
      }),
    ]);

    application.logicFunctions = logicFunctions;
    application.agents = agents;
    application.frontComponents = frontComponents;
    application.commandMenuItems = commandMenuItems;
    application.settingsMenuItems = settingsMenuItems;
    application.objects = objects;
    application.applicationVariables = applicationVariables;

    return application;
  }

  async findOneApplicationWithRelationsOrThrow({
    id,
    universalIdentifier,
    workspaceId,
  }: {
    id?: string;
    universalIdentifier?: string;
    workspaceId: string;
  }): Promise<ApplicationEntity> {
    const application = await this.findOneApplicationWithRelations({
      id,
      universalIdentifier,
      workspaceId,
    });

    if (!isDefined(application)) {
      throw new ApplicationException(
        `Application with id ${id} or universalIdentifier ${universalIdentifier} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    return application;
  }

  async countInstalledWorkspacesForApplication(
    universalIdentifier: string,
  ): Promise<number> {
    return this.applicationRepository
      .createQueryBuilder('application')
      .innerJoin('application.workspace', 'workspace')
      .where('application.universalIdentifier = :universalIdentifier', {
        universalIdentifier,
      })
      .andWhere('application.deletedAt IS NULL')
      .andWhere('workspace.deletedAt IS NULL')
      .getCount();
  }

  async isUninstallBlockedByOtherWorkspaceInstallations({
    applicationId,
    applicationRegistrationId,
    workspaceId,
  }: {
    applicationId: string;
    applicationRegistrationId?: string | null;
    workspaceId: string;
  }): Promise<boolean> {
    if (!isDefined(applicationRegistrationId)) {
      return false;
    }

    const isOwnedByWorkspace =
      await this.applicationRegistrationRepository.existsBy({
        id: applicationRegistrationId,
        ownerWorkspaceId: workspaceId,
      });

    if (!isOwnedByWorkspace) {
      return false;
    }

    const hasServerRouteLogicFunction =
      await this.logicFunctionRepository.exists(workspaceId, {
        where: { applicationId, serverRouteTriggerSettings: Not(IsNull()) },
      });

    if (!hasServerRouteLogicFunction) {
      return false;
    }

    return this.applicationRepository
      .createQueryBuilder('application')
      .innerJoin('application.workspace', 'workspace')
      .where(
        'application.applicationRegistrationId = :applicationRegistrationId',
        {
          applicationRegistrationId,
        },
      )
      .andWhere('application.workspaceId != :workspaceId', { workspaceId })
      .andWhere('application.deletedAt IS NULL')
      .andWhere('workspace.deletedAt IS NULL')
      .getExists();
  }

  async assertUninstallIsNotBlockedByOtherWorkspaceInstallationsOrThrow({
    application,
    workspaceId,
  }: {
    application: Pick<
      ApplicationEntity,
      'id' | 'universalIdentifier' | 'applicationRegistrationId'
    >;
    workspaceId: string;
  }): Promise<void> {
    const isUninstallBlocked =
      await this.isUninstallBlockedByOtherWorkspaceInstallations({
        applicationId: application.id,
        applicationRegistrationId: application.applicationRegistrationId,
        workspaceId,
      });

    if (isUninstallBlocked) {
      throw new ApplicationException(
        `Application ${application.universalIdentifier} exposes a server route and is installed in other workspaces, it cannot be uninstalled from its owner workspace ${workspaceId}`,
        ApplicationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`Other workspaces rely on this app's server route, which is served from this workspace. Transfer the app ownership to another workspace where it is installed, or uninstall it from all other workspaces, before uninstalling it here.`,
        },
      );
    }
  }

  // Number of workspaces each external (non-LOCAL) application is installed in,
  // ranked by install count. Powers the "most installed apps" gauge/leaderboard.
  // LOCAL apps (built-in Standard/Custom) exist in every workspace and are not
  // marketplace installs, so they are excluded to keep the ranking meaningful.
  async countInstalledWorkspacesByApplication({
    limit = 100,
  }: {
    limit?: number;
  } = {}): Promise<
    Array<{
      universalIdentifier: string;
      name: string;
      sourceType: string;
      installedWorkspaceCount: number;
    }>
  > {
    const rows = await this.applicationRepository
      .createQueryBuilder('application')
      .select('application.universalIdentifier', 'universalIdentifier')
      .addSelect('MAX(application.name)', 'name')
      .addSelect('MAX(application.sourceType)', 'sourceType')
      .addSelect('COUNT(*)', 'count')
      .innerJoin('application.workspace', 'workspace')
      .where('application.deletedAt IS NULL')
      .andWhere('workspace.deletedAt IS NULL')
      .andWhere('application.sourceType != :localSourceType', {
        localSourceType: ApplicationRegistrationSourceType.LOCAL,
      })
      .groupBy('application.universalIdentifier')
      .orderBy('count', 'DESC')
      .limit(limit)
      .getRawMany<{
        universalIdentifier: string;
        name: string;
        sourceType: string;
        count: string;
      }>();

    return rows.map((row) => ({
      universalIdentifier: row.universalIdentifier,
      name: row.name,
      sourceType: row.sourceType,
      installedWorkspaceCount: Number(row.count),
    }));
  }

  async createTwentyStandardApplication(
    {
      workspaceId,
      skipCacheInvalidation = false,
    }: {
      workspaceId: string;
      skipCacheInvalidation?: boolean;
    },
    queryRunner?: QueryRunner,
  ) {
    const existingApplication =
      await this.applicationLookupService.findByUniversalIdentifier({
        universalIdentifier: TWENTY_STANDARD_APPLICATION.universalIdentifier,
        workspaceId,
      });

    if (isDefined(existingApplication)) {
      return existingApplication;
    }

    const defaultPackageFields = await getDefaultApplicationPackageFields();

    const twentyStandardApplication = await this.create(
      {
        ...TWENTY_STANDARD_APPLICATION,
        logicFunctionLayerId: null,
        workspaceId,
        canBeUninstalled: false,
        packageJsonChecksum: defaultPackageFields.packageJsonChecksum,
        packageJsonFileId: null,
        yarnLockChecksum: defaultPackageFields.yarnLockChecksum,
        yarnLockFileId: null,
        availablePackages: defaultPackageFields.availablePackages,
      },
      queryRunner,
    );

    await this.uploadDefaultPackageFilesAndSetFileIds(
      twentyStandardApplication,
      queryRunner,
    );

    if (!skipCacheInvalidation) {
      await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    }

    return twentyStandardApplication;
  }

  async createWorkspaceCustomApplication(
    {
      workspaceId,
      applicationId,
    }: {
      workspaceId: string;
      applicationId: string;
    },
    queryRunner?: QueryRunner,
  ) {
    const defaultPackageFields = await getDefaultApplicationPackageFields({
      directory: WORKSPACE_CUSTOM_APPLICATION_DEPENDENCIES_DIRECTORY_NAME,
    });

    const applicationRegistration =
      await this.createWorkspaceCustomApplicationRegistration(
        {
          workspaceId,
          universalIdentifier: applicationId,
        },
        queryRunner,
      );

    const workspaceCustomApplication = await this.create(
      {
        description: null,
        name: WORKSPACE_CUSTOM_APPLICATION_NAME,
        sourcePath: 'workspace-custom',
        version: '1.0.1',
        universalIdentifier: applicationId,
        workspaceId,
        id: applicationId,
        sourceType: applicationRegistration.sourceType,
        applicationRegistrationId: applicationRegistration.id,
        logicFunctionLayerId: null,
        canBeUninstalled: false,
        packageJsonChecksum: defaultPackageFields.packageJsonChecksum,
        packageJsonFileId: null,
        yarnLockChecksum: defaultPackageFields.yarnLockChecksum,
        yarnLockFileId: null,
        availablePackages: defaultPackageFields.availablePackages,
      },
      queryRunner,
    );

    await this.uploadPackageFilesAndSetFileIds({
      application: workspaceCustomApplication,
      packageJsonContent: defaultPackageFields.packageJsonContent,
      yarnLockContent: defaultPackageFields.yarnLockContent,
      queryRunner,
    });

    return workspaceCustomApplication;
  }

  async createWorkspaceCustomApplicationRegistration(
    {
      workspaceId,
      universalIdentifier,
    }: {
      workspaceId: string;
      universalIdentifier: string;
    },
    queryRunner?: QueryRunner,
  ): Promise<ApplicationRegistrationEntity> {
    const applicationRegistration =
      this.applicationRegistrationRepository.create({
        universalIdentifier,
        name: WORKSPACE_CUSTOM_APPLICATION_NAME,
        oAuthClientId: v4(),
        oAuthClientSecretHash: null,
        oAuthRedirectUris: [],
        oAuthScopes: [],
        ownerWorkspaceId: workspaceId,
        sourceType: ApplicationRegistrationSourceType.LOCAL,
        createdByUserId: null,
      });

    if (queryRunner) {
      return queryRunner.manager.save(
        ApplicationRegistrationEntity,
        applicationRegistration,
      );
    }

    return this.applicationRegistrationRepository.save(applicationRegistration);
  }

  async uploadDefaultPackageFilesAndSetFileIds(
    application: Pick<
      ApplicationEntity,
      'id' | 'universalIdentifier' | 'workspaceId'
    >,
    queryRunner?: QueryRunner,
  ): Promise<void> {
    const workspaceRepository =
      queryRunner?.manager.getRepository(WorkspaceEntity) ??
      this.workspaceRepository;
    const workspace = await workspaceRepository.findOne({
      where: { id: application.workspaceId },
      select: ['workspaceCustomApplicationId'],
    });
    const { packageJsonContent, yarnLockContent } =
      await getDefaultApplicationPackageFieldsForApplication({
        applicationId: application.id,
        workspaceCustomApplicationId: workspace?.workspaceCustomApplicationId,
      });

    await this.uploadPackageFilesAndSetFileIds({
      application,
      packageJsonContent,
      yarnLockContent,
      queryRunner,
    });
  }

  async uploadPackageFilesAndSetFileIds({
    application,
    packageJsonContent,
    yarnLockContent,
    queryRunner,
  }: {
    application: Pick<
      ApplicationEntity,
      'id' | 'universalIdentifier' | 'workspaceId'
    >;
    packageJsonContent: string;
    yarnLockContent: string;
    queryRunner?: QueryRunner;
  }): Promise<void> {
    const { packageJsonChecksum, yarnLockChecksum } =
      computeApplicationPackageChecksums({
        packageJsonContent,
        yarnLockContent,
      });
    const availablePackages = parseAvailablePackagesFromPackageJsonAndYarnLock(
      packageJsonContent,
      yarnLockContent,
    );

    const packageJsonFile = await this.fileStorageService.writeFile({
      sourceFile: packageJsonContent,
      fileFolder: FileFolder.Dependencies,
      applicationUniversalIdentifier: application.universalIdentifier,
      applicationId: application.id,
      workspaceId: application.workspaceId,
      resourcePath: 'package.json',
      settings: { isTemporaryFile: false, toDelete: false },
      queryRunner,
    });

    const yarnLockFile = await this.fileStorageService.writeFile({
      sourceFile: yarnLockContent,
      fileFolder: FileFolder.Dependencies,
      applicationUniversalIdentifier: application.universalIdentifier,
      applicationId: application.id,
      workspaceId: application.workspaceId,
      resourcePath: 'yarn.lock',
      settings: { isTemporaryFile: false, toDelete: false },
      queryRunner,
    });

    if (queryRunner) {
      await queryRunner.manager.update(
        ApplicationEntity,
        { id: application.id },
        {
          packageJsonFileId: packageJsonFile.id,
          yarnLockFileId: yarnLockFile.id,
          packageJsonChecksum,
          yarnLockChecksum,
          availablePackages,
        },
      );
    } else {
      await this.update(application.id, {
        packageJsonFileId: packageJsonFile.id,
        yarnLockFileId: yarnLockFile.id,
        packageJsonChecksum,
        yarnLockChecksum,
        availablePackages,
        workspaceId: application.workspaceId,
      });
    }
  }

  private async broadcastApplicationEvent({
    type,
    application,
    updatedFields,
  }: {
    type: 'created' | 'updated' | 'deleted';
    application: ApplicationEntity;
    updatedFields?: string[];
  }): Promise<void> {
    const serializedApplication = serializeApplicationForBroadcast(application);

    try {
      await this.workspaceEventBroadcaster.broadcast({
        workspaceId: application.workspaceId,
        events: [
          {
            type,
            entityName: 'application',
            recordId: application.id,
            properties: {
              ...(isDefined(updatedFields) ? { updatedFields } : {}),
              ...(type === 'deleted'
                ? { before: serializedApplication }
                : { after: serializedApplication }),
            },
          },
        ],
      });
    } catch (error) {
      this.logger.warn(
        `Failed to broadcast ${type} event for application ${application.universalIdentifier} in workspace ${application.workspaceId}`,
        error,
      );
    }
  }

  async create(
    data: Partial<ApplicationEntity> & { workspaceId: string },
    queryRunner?: QueryRunner,
  ): Promise<ApplicationEntity> {
    if (queryRunner) {
      return queryRunner.manager.save(ApplicationEntity, data);
    }

    const savedApplication =
      await this.applicationRepository.insertAndReturnOne(
        data.workspaceId,
        data as QueryDeepPartialEntity<ApplicationEntity>,
      );

    await this.workspaceCacheService.invalidateAndRecompute(data.workspaceId, [
      'flatApplicationMaps',
    ]);

    await this.broadcastApplicationEvent({
      type: 'created',
      application: savedApplication,
    });

    return savedApplication;
  }

  async broadcastFrontComponentSharedDependenciesChecksumUpdates({
    workspaceId,
    applicationId,
    frontComponentSharedDependenciesChecksum,
  }: {
    workspaceId: string;
    applicationId: string;
    frontComponentSharedDependenciesChecksum: string | null;
  }): Promise<void> {
    try {
      const frontComponents = await this.frontComponentRepository.find(
        workspaceId,
        { select: ['id'], where: { applicationId } },
      );

      await this.workspaceEventBroadcaster.broadcast({
        workspaceId,
        events: frontComponents.map((frontComponent) => ({
          type: 'updated',
          entityName: 'frontComponent',
          recordId: frontComponent.id,
          properties: {
            updatedFields: ['frontComponentSharedDependenciesChecksum'],
            after: {
              id: frontComponent.id,
              frontComponentSharedDependenciesChecksum,
            },
          },
        })),
      });
    } catch (error) {
      this.logger.warn(
        `Failed to broadcast the shared dependencies checksum update for application ${applicationId} in workspace ${workspaceId}`,
        error,
      );
    }
  }

  async grantIframeMediaPermissions({
    applicationId,
    workspaceId,
    permissions,
  }: {
    applicationId: string;
    workspaceId: string;
    permissions: IframeMediaPermission[];
  }): Promise<ApplicationEntity> {
    const grantQuery =
      buildApplicationIframeMediaPermissionGrantQuery(permissions);

    await this.applicationRepository
      .createQueryBuilder()
      .update()
      .set({ grantedIframeMediaPermissions: () => grantQuery.query })
      .where({ id: applicationId, workspaceId, deletedAt: IsNull() })
      .setParameters(grantQuery.parameters)
      .execute();

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatApplicationMaps',
    ]);

    const application = await this.findOneApplicationOrThrow({
      id: applicationId,
      workspaceId,
    });

    await this.broadcastApplicationEvent({
      type: 'updated',
      application,
      updatedFields: ['grantedIframeMediaPermissions'],
    });

    return application;
  }

  async update(
    id: string,
    data: QueryDeepPartialEntity<ApplicationEntity> & {
      workspaceId: string;
    },
    where: FindOptionsWhere<ApplicationEntity> = {},
  ): Promise<ApplicationEntity> {
    const { affected } = await this.applicationRepository.update(
      data.workspaceId,
      { ...where, id },
      data,
    );

    if (affected === 0) {
      return this.findOneApplicationOrThrow({
        id,
        workspaceId: data.workspaceId,
      });
    }

    await this.workspaceCacheService.invalidateAndRecompute(data.workspaceId, [
      'flatApplicationMaps',
    ]);

    const updatedApplication = await this.applicationRepository.findOne(
      data.workspaceId,
      {
        where: { id },
      },
    );

    if (!isDefined(updatedApplication)) {
      throw new ApplicationException(
        `Application with id ${id} not found after update`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    await this.broadcastApplicationEvent({
      type: 'updated',
      application: updatedApplication,
      updatedFields: Object.keys(data).filter(
        (field) => field !== 'workspaceId',
      ),
    });

    return updatedApplication;
  }

  async delete({
    universalIdentifier,
    workspaceId,
    assertDeletable,
  }: {
    universalIdentifier: string;
    workspaceId: string;
    assertDeletable?: (entityManager: EntityManager) => Promise<void>;
  }) {
    const application =
      await this.applicationLookupService.findByUniversalIdentifier({
        universalIdentifier,
        workspaceId,
      });

    if (!isDefined(application)) {
      throw new ApplicationException(
        `Application with universalIdentifier ${universalIdentifier} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    const queryRunner = this.coreDataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await assertDeletable?.(queryRunner.manager);

      await queryRunner.manager.update(
        ApplicationEntity,
        { id: application.id },
        { packageJsonFileId: null, yarnLockFileId: null },
      );

      await this.fileStorageService.deleteApplicationFileRows({
        applicationId: application.id,
        workspaceId,
        queryRunner,
      });

      await queryRunner.manager.delete(ApplicationEntity, {
        universalIdentifier,
        workspaceId,
      });

      await queryRunner.commitTransaction();
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
        await this.fileStorageService.invalidateStorageStock({
          workspaceId,
          applicationId: application.id,
        });
      }

      throw error;
    } finally {
      await queryRunner.release();
    }

    try {
      await this.fileStorageService.deleteApplicationFilesFromStorage({
        workspaceId,
        applicationUniversalIdentifier: universalIdentifier,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to delete storage folder for application ${universalIdentifier} in workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatApplicationMaps',
    ]);

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      ...ALL_FLAT_ENTITY_MAPS_PROPERTIES,
      'userApplicationVariableValueMaps',
    ]);

    await this.broadcastApplicationEvent({
      type: 'deleted',
      application,
    });

    this.emitInstallationChanged({ universalIdentifier, workspaceId });
  }

  emitInstallationChanged({
    universalIdentifier,
    workspaceId,
  }: {
    universalIdentifier: string;
    workspaceId: string;
  }): void {
    this.workspaceEventEmitter.emitCustomBatchEvent<ApplicationInstallationChangedEvent>(
      APPLICATION_INSTALLATION_CHANGED_EVENT,
      [{ applicationUniversalIdentifier: universalIdentifier }],
      workspaceId,
    );
  }
}
