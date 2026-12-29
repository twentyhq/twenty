import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import crypto from 'crypto';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import * as bcrypt from 'bcrypt';
import isEqual from 'lodash.isequal';
import {
  type ApplicationBilling,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  type Manifest,
} from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';
import {
  isDefined,
  isNonEmptyArray,
  isValidUuid,
  validateRedirectUri,
} from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import {
  In,
  IsNull,
  type DeepPartial,
  type FindOptionsWhere,
  type Repository,
} from 'typeorm';
import { type QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { v4 } from 'uuid';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { shouldRefreshApplicationRegistrationOnInstall } from 'src/engine/core-modules/application/application-install/utils/should-refresh-application-registration-on-install.util';
import { type BundledApplication } from 'src/engine/core-modules/application/application-bundled/types/bundled-application.type';
import { MARKETPLACE_CATALOG_CACHE_ENTITY_ID } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-apps-cache.constant';
import { MARKETPLACE_FEATURED_APPLICATIONS } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-featured-applications.constant';
import { ALL_OAUTH_SCOPES } from 'src/engine/core-modules/application/application-oauth/constants/oauth-scopes';
import { ApplicationRegistrationVariableService } from 'src/engine/core-modules/application/application-registration-variable/application-registration-variable.service';
import {
  ApplicationRegistrationVersionService,
  type CreateApplicationRegistrationVersionParams,
} from 'src/engine/core-modules/application/application-registration-version/application-registration-version.service';
import { findReservedVariableNamesInApplicationManifest } from 'src/engine/core-modules/application/utils/find-reserved-variable-names-in-application-manifest.util';
import { areApplicationBillingPricesValid } from 'src/engine/core-modules/application/utils/are-application-billing-prices-valid.util';
import { ApplicationRegistrationAssetUrlService } from 'src/engine/core-modules/application/application-registration/application-registration-asset-url.service';
import { ApplicationRegistrationLookupService } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.service';
import { isVerifiedOAuthClientUniversalIdentifier } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/is-verified-oauth-client-universal-identifier.util';
import { type OAuthClientLogoRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/types/oauth-client-logo-registration.type';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { APPLICATION_REGISTRATION_WITHOUT_MANIFEST_SELECT } from 'src/engine/core-modules/application/application-registration/constants/application-registration-without-manifest-select.constant';
import {
  ApplicationRegistrationException,
  ApplicationRegistrationExceptionCode,
} from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { type UpdateApplicationRegistrationBillingInput } from 'src/engine/core-modules/application/application-registration/dtos/update-application-registration-billing.input';
import { type UpdateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/update-application-registration-billing-price.input';
import { type CreateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/create-application-registration-billing-price.input';
import { type DeleteApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/delete-application-registration-billing-price.input';
import { type ApplicationRegistrationBillingPriceChange } from 'src/engine/core-modules/application/application-registration/types/application-registration-billing-price-change.type';
import { applyApplicationRegistrationBillingPriceChangeOrThrow } from 'src/engine/core-modules/application/application-registration/utils/apply-application-registration-billing-price-change-or-throw.util';
import {
  type AdminUpdateApplicationRegistrationInput,
  type AdminUpdateApplicationRegistrationPayload,
} from 'src/engine/core-modules/application/application-registration/dtos/admin-update-application-registration.input';
import { type ApplicationRegistrationInstalledWorkspacesDTO } from 'src/engine/core-modules/application/application-registration/dtos/application-registration-installed-workspaces.dto';
import { type ApplicationRegistrationStatsDTO } from 'src/engine/core-modules/application/application-registration/dtos/application-registration-stats.dto';
import { type ClaimableApplicationRegistrationDTO } from 'src/engine/core-modules/application/application-registration/dtos/claimable-application-registration.dto';
import { type CreateApplicationRegistrationInput } from 'src/engine/core-modules/application/application-registration/dtos/create-application-registration.input';
import { type PaginatedApplicationRegistrationsDTO } from 'src/engine/core-modules/application/application-registration/dtos/paginated-application-registrations.dto';
import {
  type UpdateApplicationRegistrationInput,
  type UpdateApplicationRegistrationPayload,
} from 'src/engine/core-modules/application/application-registration/dtos/update-application-registration.input';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type ApplicationInstallation } from 'src/engine/core-modules/application/application-registration/types/application-installation.type';
import { buildRegistrationManifestUpdateFields } from 'src/engine/core-modules/application/application-registration/utils/build-registration-manifest-update-fields.util';
import { buildApplicationRegistrationBillingOperationAmountsOrThrow } from 'src/engine/core-modules/application/application-registration/utils/build-application-registration-billing-operation-amounts-or-throw.util';
import { fromManifestApplicationToRegistrationFields } from 'src/engine/core-modules/application/application-registration/utils/from-manifest-application-to-registration-fields.util';
import { getApplicationAuthorDisplayName } from 'src/engine/core-modules/application/application-registration/utils/get-application-author-display-name.util';
import { serializeApplicationRegistrationForBroadcast } from 'src/engine/core-modules/application/application-registration/utils/serialize-application-registration-for-broadcast.util';
import { sortApplicationRegistrationsForAdmin } from 'src/engine/core-modules/application/application-registration/utils/sort-application-registrations-for-admin.util';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import {
  UPGRADE_APPLICATIONS_JOB_NAME,
  type UpgradeApplicationsJobData,
} from 'src/engine/core-modules/application/jobs/upgrade-applications.job-constants';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { ApplicationRegistrationBillingService } from 'src/engine/core-modules/application/application-registration-billing/application-registration-billing.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { ServerFileStorageService } from 'src/engine/core-modules/file-storage/services/server-file-storage.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { type CreditUsedItemDTO } from 'src/engine/core-modules/usage/dtos/credit-used-item.dto';
import { UsageAnalyticsService } from 'src/engine/core-modules/usage/services/usage-analytics.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceEventBroadcaster } from 'src/engine/subscriptions/workspace-event-broadcaster/workspace-event-broadcaster.service';

const BCRYPT_SALT_ROUNDS = 10;

const MAX_APPLICATION_REGISTRATIONS_PAGE_SIZE = 100;

const APPLICATION_REGISTRATION_UPDATE_LOCK_OPTIONS = {
  ttl: 60_000,
  ms: 500,
  maxRetries: 120,
};

export type UpsertApplicationRegistrationFromCatalogParams = {
  universalIdentifier: string;
  name: string;
  sourceType: ApplicationRegistrationSourceType;
  sourcePackage: string | null;
  latestAvailableVersion: string | null;
  manifest: Manifest;
};

export type ApplicationRegistrationCatalogCard = {
  id: string;
  universalIdentifier: string;
  name: string;
  sourcePackage: string | null;
  isListed: boolean;
  description: string | null;
  author: string | null;
  category: string | null;
  logoUrl: string | null;
  requiredServerVersionRange: string | null;
  hasMcpServers: boolean;
};

@Injectable()
export class ApplicationRegistrationService {
  private readonly logger = new Logger(ApplicationRegistrationService.name);

  constructor(
    @InjectRepository(ApplicationRegistrationEntity)
    private readonly applicationRegistrationRepository: Repository<ApplicationRegistrationEntity>,
    // Stats aggregate over every workspace that installed the app
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(ApplicationEntity)
    private readonly applicationRepository: Repository<ApplicationEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly applicationRegistrationVariableService: ApplicationRegistrationVariableService,
    private readonly applicationRegistrationAssetUrlService: ApplicationRegistrationAssetUrlService,
    private readonly serverFileStorageService: ServerFileStorageService,
    private readonly fileStorageService: FileStorageService,
    private readonly applicationRegistrationVersionService: ApplicationRegistrationVersionService,
    private readonly cacheLockService: CacheLockService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly metricsService: MetricsService,
    private readonly usageAnalyticsService: UsageAnalyticsService,
    @InjectMessageQueue(MessageQueue.applicationUpgradeQueue)
    private readonly applicationUpgradeQueueService: MessageQueueService,
    private readonly workspaceEventBroadcaster: WorkspaceEventBroadcaster,
    private readonly applicationRegistrationLookupService: ApplicationRegistrationLookupService,
    private readonly applicationRegistrationBillingService: ApplicationRegistrationBillingService,
  ) {}

  async broadcastApplicationRegistrationUpdatedById(
    applicationRegistrationId: string,
    registrationBeforeUpdate?: ApplicationRegistrationEntity,
  ): Promise<void> {
    try {
      const updatedRegistration =
        await this.applicationRegistrationRepository.findOne({
          select: APPLICATION_REGISTRATION_WITHOUT_MANIFEST_SELECT,
          where: { id: applicationRegistrationId },
        });

      if (!isDefined(updatedRegistration)) {
        return;
      }

      const serializedUpdatedRegistration =
        serializeApplicationRegistrationForBroadcast(updatedRegistration);

      if (
        isDefined(registrationBeforeUpdate) &&
        isEqual(
          serializeApplicationRegistrationForBroadcast(
            registrationBeforeUpdate,
          ),
          serializedUpdatedRegistration,
        )
      ) {
        return;
      }

      await this.broadcastApplicationRegistrationEvent({
        type: 'updated',
        applicationRegistration: updatedRegistration,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to reload application registration ${applicationRegistrationId} for broadcast`,
        error,
      );
    }
  }

  private async broadcastApplicationRegistrationEvent({
    type,
    applicationRegistration,
  }: {
    type: 'created' | 'updated' | 'deleted';
    applicationRegistration: ApplicationRegistrationEntity;
  }): Promise<void> {
    const { ownerWorkspaceId } = applicationRegistration;

    if (!isDefined(ownerWorkspaceId)) {
      return;
    }

    const serializedApplicationRegistration =
      serializeApplicationRegistrationForBroadcast(applicationRegistration);

    try {
      await this.workspaceEventBroadcaster.broadcast({
        workspaceId: ownerWorkspaceId,
        events: [
          {
            type,
            entityName: 'applicationRegistration',
            recordId: applicationRegistration.id,
            properties:
              type === 'deleted'
                ? { before: serializedApplicationRegistration }
                : { after: serializedApplicationRegistration },
          },
        ],
      });
    } catch (error) {
      this.logger.warn(
        `Failed to broadcast ${type} event for application registration ${applicationRegistration.universalIdentifier} in workspace ${ownerWorkspaceId}`,
        error,
      );
    }
  }

  // Best-effort: a queue outage must not fail the publish flow
  async enqueueAutoUpgradeApplications(
    applicationRegistrationId: string,
  ): Promise<void> {
    try {
      await this.applicationUpgradeQueueService.add<UpgradeApplicationsJobData>(
        UPGRADE_APPLICATIONS_JOB_NAME,
        { applicationRegistrationId, onlyAutoUpgrade: true },
        { isSystemJob: true },
      );
    } catch (error) {
      this.logger.error(
        `Failed to enqueue auto-upgrade for registration ${applicationRegistrationId}`,
        error,
      );
    }
  }

  private async invalidateMarketplaceAppsCache(): Promise<void> {
    try {
      await this.coreEntityCacheService.invalidate(
        'marketplaceCatalog',
        MARKETPLACE_CATALOG_CACHE_ENTITY_ID,
      );
    } catch (error) {
      this.logger.error('Failed to invalidate marketplace apps cache', error);
    }
  }

  emitRegistrationPublishMetric({
    isNewRegistration,
    universalIdentifier,
    name,
    sourceType,
    version,
  }: {
    isNewRegistration: boolean;
    universalIdentifier: string;
    name: string;
    sourceType: string;
    version?: string | null;
  }): void {
    this.metricsService.incrementCounterBy({
      key: isNewRegistration
        ? MetricsKeys.AppRegistrationCreated
        : MetricsKeys.AppRegistrationVersionPublished,
      amount: 1,
      attributes: {
        universal_identifier: universalIdentifier,
        app_name: name,
        source_type: sourceType,
        version: version ?? 'unknown',
      },
    });
  }

  async findMany(
    ownerWorkspaceId: string,
  ): Promise<ApplicationRegistrationEntity[]> {
    return this.applicationRegistrationRepository.find({
      select: APPLICATION_REGISTRATION_WITHOUT_MANIFEST_SELECT,
      where: { ownerWorkspaceId },
      order: { createdAt: 'DESC' },
    });
  }

  async findAll({
    limit,
    offset,
    searchTerm,
    isPreInstalledOnly,
    sourceTypes,
    isListed,
    isConfigured,
  }: {
    limit: number;
    offset: number;
    searchTerm?: string;
    isPreInstalledOnly?: boolean;
    sourceTypes?: ApplicationRegistrationSourceType[];
    isListed?: boolean;
    isConfigured?: boolean;
  }): Promise<PaginatedApplicationRegistrationsDTO> {
    const safeLimit = Math.min(
      Math.max(limit, 1),
      MAX_APPLICATION_REGISTRATIONS_PAGE_SIZE,
    );
    const safeOffset = Math.max(offset, 0);

    const trimmedSearch = searchTerm?.trim();

    const queryBuilder = this.applicationRegistrationRepository
      .createQueryBuilder('registration')
      .select(
        APPLICATION_REGISTRATION_WITHOUT_MANIFEST_SELECT.map(
          (column) => `registration.${column}`,
        ),
      );

    if (isPreInstalledOnly) {
      queryBuilder.andWhere('registration."isPreInstalled" = true');
    }

    if (isNonEmptyArray(sourceTypes)) {
      queryBuilder.andWhere('registration."sourceType" IN (:...sourceTypes)', {
        sourceTypes,
      });
    }

    if (isDefined(isListed)) {
      queryBuilder.andWhere('registration."isListed" = :isListed', {
        isListed,
      });
    }

    if (isDefined(trimmedSearch) && trimmedSearch.length > 0) {
      queryBuilder.andWhere(
        `(registration.name ILIKE :searchTerm
          OR registration."sourcePackage" ILIKE :searchTerm
          OR registration."universalIdentifier"::text ILIKE :searchTerm)`,
        { searchTerm: `%${trimmedSearch}%` },
      );
    }

    const matchingRegistrations = await queryBuilder.getMany();

    if (matchingRegistrations.length === 0) {
      return { registrations: [], totalCount: 0, hasMore: false };
    }

    const matchingRegistrationIds = matchingRegistrations.map(
      (registration) => registration.id,
    );

    const [isConfiguredByRegistrationId, installCountByRegistrationId] =
      await Promise.all([
        this.applicationRegistrationVariableService.isConfiguredBatch(
          matchingRegistrationIds,
        ),
        this.countInstalledWorkspacesByApplicationRegistrationIds(
          matchingRegistrationIds,
        ),
      ]);

    const filteredRegistrations = isDefined(isConfigured)
      ? matchingRegistrations.filter(
          (registration) =>
            (isConfiguredByRegistrationId.get(registration.id) ?? false) ===
            isConfigured,
        )
      : matchingRegistrations;

    const sortedRegistrations = sortApplicationRegistrationsForAdmin({
      registrations: filteredRegistrations,
      isConfiguredByRegistrationId,
      installCountByRegistrationId,
    });

    return {
      registrations: sortedRegistrations
        .slice(safeOffset, safeOffset + safeLimit)
        .map((registration) => ({
          ...registration,
          isConfigured:
            isConfiguredByRegistrationId.get(registration.id) ?? false,
          installCount: installCountByRegistrationId.get(registration.id) ?? 0,
        })),
      totalCount: sortedRegistrations.length,
      hasMore: safeOffset + safeLimit < sortedRegistrations.length,
    };
  }

  async countInstalledWorkspacesByApplicationRegistrationIds(
    applicationRegistrationIds: string[],
  ): Promise<Map<string, number>> {
    if (!isNonEmptyArray(applicationRegistrationIds)) {
      return new Map();
    }

    const installCounts: {
      applicationRegistrationId: string;
      installCount: number;
    }[] = await this.applicationRepository
      .createQueryBuilder('application')
      .select(
        'application."applicationRegistrationId"',
        'applicationRegistrationId',
      )
      .addSelect('COUNT(*)::int', 'installCount')
      .innerJoin('application.workspace', 'workspace')
      .where(
        'application."applicationRegistrationId" IN (:...applicationRegistrationIds)',
        { applicationRegistrationIds },
      )
      .andWhere('application."deletedAt" IS NULL')
      .andWhere('workspace."deletedAt" IS NULL')
      .groupBy('application."applicationRegistrationId"')
      .getRawMany();

    return new Map(
      installCounts.map(({ applicationRegistrationId, installCount }) => [
        applicationRegistrationId,
        installCount,
      ]),
    );
  }

  async findOneByIdGlobal(id: string): Promise<ApplicationRegistrationEntity> {
    const registration = await this.applicationRegistrationRepository.findOne({
      select: APPLICATION_REGISTRATION_WITHOUT_MANIFEST_SELECT,
      where: { id },
    });

    if (!registration) {
      throw new ApplicationRegistrationException(
        `Application registration with id ${id} not found`,
        ApplicationRegistrationExceptionCode.APPLICATION_REGISTRATION_NOT_FOUND,
      );
    }

    return registration;
  }

  async createWithClientSecret({
    input,
    ownerWorkspaceId,
    createdByUserId,
  }: {
    input: CreateApplicationRegistrationInput;
    ownerWorkspaceId: string;
    createdByUserId: string | null;
  }): Promise<{
    applicationRegistration: ApplicationRegistrationEntity;
    clientSecret: string;
  }> {
    if (isDefined(input.oAuthRedirectUris)) {
      this.validateRedirectUris(input.oAuthRedirectUris);
    }

    if (isDefined(input.oAuthScopes)) {
      this.validateScopes(input.oAuthScopes);
    }

    const { clientSecret, clientSecretHash } =
      await this.generateClientSecret();

    const applicationRegistration = await this.create({
      universalIdentifier: input.universalIdentifier ?? v4(),
      name: input.name,
      oAuthClientId: v4(),
      oAuthClientSecretHash: clientSecretHash,
      oAuthRedirectUris: input.oAuthRedirectUris ?? [],
      oAuthScopes: input.oAuthScopes ?? [],
      createdByUserId,
      ownerWorkspaceId,
    });

    return { applicationRegistration, clientSecret };
  }

  async create(
    fields: DeepPartial<ApplicationRegistrationEntity> & {
      universalIdentifier: string;
    },
  ): Promise<ApplicationRegistrationEntity> {
    const existingByUid =
      await this.applicationRegistrationLookupService.findOneByUniversalIdentifierGlobal(
        fields.universalIdentifier,
      );

    if (
      isDefined(existingByUid) ||
      fields.universalIdentifier.toLowerCase() ===
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER ||
      isVerifiedOAuthClientUniversalIdentifier(fields.universalIdentifier)
    ) {
      throw new ApplicationRegistrationException(
        `Universal identifier ${fields.universalIdentifier} is already claimed`,
        ApplicationRegistrationExceptionCode.UNIVERSAL_IDENTIFIER_ALREADY_CLAIMED,
      );
    }

    const saved = await this.applicationRegistrationRepository.save(
      this.applicationRegistrationRepository.create(fields),
    );

    await this.invalidateMarketplaceAppsCache();

    await this.broadcastApplicationRegistrationEvent({
      type: 'created',
      applicationRegistration: saved,
    });

    return saved;
  }

  async update(
    input: UpdateApplicationRegistrationInput,
    ownerWorkspaceId: string,
  ): Promise<ApplicationRegistrationEntity> {
    const { id, update } = input;

    const existingRegistration =
      await this.applicationRegistrationLookupService.findOneByIdOrThrow({
        applicationRegistrationId: id,
        ownerWorkspaceId,
      });

    await this.applyUpdate({ id, update });

    await this.broadcastApplicationRegistrationUpdatedById(
      id,
      existingRegistration,
    );

    return this.applicationRegistrationLookupService.findOneByIdOrThrow({
      applicationRegistrationId: id,
      ownerWorkspaceId,
    });
  }

  async updateBilling({
    input: { id, billingOperationAmounts: billingOperationAmountInputs },
    ownerWorkspaceId,
  }: {
    input: UpdateApplicationRegistrationBillingInput;
    ownerWorkspaceId: string;
  }): Promise<ApplicationRegistrationEntity> {
    await this.applicationRegistrationLookupService.findOneByIdOrThrow({
      applicationRegistrationId: id,
      ownerWorkspaceId,
    });

    if (isDefined(billingOperationAmountInputs)) {
      await this.applicationRegistrationRepository.update(id, {
        billingOperationAmounts:
          buildApplicationRegistrationBillingOperationAmountsOrThrow(
            billingOperationAmountInputs,
          ),
      });
      await this.invalidateMarketplaceAppsCache();
    }

    return this.applicationRegistrationLookupService.findOneByIdOrThrow({
      applicationRegistrationId: id,
      ownerWorkspaceId,
    });
  }

  async createBillingPrice({
    input: { applicationRegistrationId, ...billingPrice },
    ownerWorkspaceId,
  }: {
    input: CreateApplicationRegistrationBillingPriceInput;
    ownerWorkspaceId: string;
  }): Promise<ApplicationRegistrationEntity> {
    return this.changeBillingPrice({
      applicationRegistrationId,
      ownerWorkspaceId,
      change: { type: 'create', billingPrice },
    });
  }

  async updateBillingPrice({
    input: { applicationRegistrationId, universalIdentifier, ...billingPrice },
    ownerWorkspaceId,
  }: {
    input: UpdateApplicationRegistrationBillingPriceInput;
    ownerWorkspaceId: string;
  }): Promise<ApplicationRegistrationEntity> {
    return this.changeBillingPrice({
      applicationRegistrationId,
      ownerWorkspaceId,
      change: { type: 'update', universalIdentifier, billingPrice },
    });
  }

  async deleteBillingPrice({
    input: { applicationRegistrationId, universalIdentifier },
    ownerWorkspaceId,
  }: {
    input: DeleteApplicationRegistrationBillingPriceInput;
    ownerWorkspaceId: string;
  }): Promise<ApplicationRegistrationEntity> {
    return this.changeBillingPrice({
      applicationRegistrationId,
      ownerWorkspaceId,
      change: { type: 'delete', universalIdentifier },
    });
  }

  private async changeBillingPrice({
    applicationRegistrationId,
    ownerWorkspaceId,
    change,
  }: {
    applicationRegistrationId: string;
    ownerWorkspaceId: string;
    change: ApplicationRegistrationBillingPriceChange;
  }): Promise<ApplicationRegistrationEntity> {
    // The row lock makes concurrent changes apply one after the other: without it the last write drops the first
    await this.applicationRegistrationRepository.manager.transaction(
      async (entityManager) => {
        const transactionalRepository = entityManager.getRepository(
          ApplicationRegistrationEntity,
        );
        const registration = await transactionalRepository.findOne({
          where: { id: applicationRegistrationId, ownerWorkspaceId },
          select: { id: true, billingPrices: true },
          lock: { mode: 'pessimistic_write' },
        });

        if (!isDefined(registration)) {
          throw new ApplicationRegistrationException(
            `Application registration with id ${applicationRegistrationId} not found`,
            ApplicationRegistrationExceptionCode.APPLICATION_REGISTRATION_NOT_FOUND,
          );
        }

        await transactionalRepository.update(applicationRegistrationId, {
          billingPrices: applyApplicationRegistrationBillingPriceChangeOrThrow({
            existingBillingPrices: registration.billingPrices ?? [],
            change,
          }),
        });
      },
    );
    await this.invalidateMarketplaceAppsCache();

    return this.applicationRegistrationLookupService.findOneByIdOrThrow({
      applicationRegistrationId,
      ownerWorkspaceId,
    });
  }

  async updateGlobal(
    input: AdminUpdateApplicationRegistrationInput,
  ): Promise<ApplicationRegistrationEntity> {
    const {
      id,
      update: { isListed, isPreInstalled, ...update },
    } = input;

    await this.findOneByIdGlobal(id);
    await this.applyUpdate({
      id,
      update,
      instanceFlags: { isListed, isPreInstalled },
    });

    return this.findOneByIdGlobal(id);
  }

  // Instance-wide flags are kept apart from the payload so the workspace-scoped update cannot set them
  private async applyUpdate({
    id,
    update,
    instanceFlags = {},
  }: {
    id: string;
    update: UpdateApplicationRegistrationPayload;
    instanceFlags?: Pick<
      AdminUpdateApplicationRegistrationPayload,
      'isListed' | 'isPreInstalled'
    >;
  }): Promise<void> {
    if (isDefined(update.oAuthRedirectUris)) {
      this.validateRedirectUris(update.oAuthRedirectUris);
    }

    if (isDefined(update.oAuthScopes)) {
      this.validateScopes(update.oAuthScopes);
    }

    const updateData: Record<string, unknown> = {};

    if (isDefined(update.name)) {
      updateData.name = update.name;
    }
    if (isDefined(update.oAuthRedirectUris)) {
      updateData.oAuthRedirectUris = update.oAuthRedirectUris;
    }
    if (isDefined(update.oAuthScopes)) {
      updateData.oAuthScopes = update.oAuthScopes;
    }
    if (isDefined(instanceFlags.isListed)) {
      updateData.isListed = instanceFlags.isListed;
    }
    if (isDefined(instanceFlags.isPreInstalled)) {
      updateData.isPreInstalled = instanceFlags.isPreInstalled;
    }

    if (Object.keys(updateData).length === 0) {
      return;
    }

    await this.applicationRegistrationRepository.update(id, updateData);
    await this.invalidateMarketplaceAppsCache();
  }

  async updateFromManifest({
    applicationRegistrationId,
    manifest,
    sourceType,
    latestAvailableVersion,
    preventVersionDowngrade = false,
    registrationBeforeUpdate,
    additionalFields,
    publishedVersion,
  }: {
    applicationRegistrationId: string;
    manifest: Manifest;
    publishedVersion?: Omit<
      CreateApplicationRegistrationVersionParams,
      'applicationRegistrationId'
    >;
    sourceType?: ApplicationRegistrationSourceType;
    // null clears the stored version; undefined leaves it untouched.
    latestAvailableVersion?: string | null;
    preventVersionDowngrade?: boolean;
    registrationBeforeUpdate?: ApplicationRegistrationEntity;
    additionalFields?: Partial<
      Pick<
        ApplicationRegistrationEntity,
        | 'name'
        | 'sourcePackage'
        | 'tarballFileId'
        | 'isListed'
        | 'ownerWorkspaceId'
      >
    >;
  }): Promise<{
    registration: ApplicationRegistrationEntity;
    isNewerVersion: boolean;
  } | null> {
    return this.cacheLockService.withLock(
      async () => {
        const existing =
          await this.applicationRegistrationRepository.findOneOrFail({
            where: { id: applicationRegistrationId },
          });

        const isSameOrNewerVersion =
          isDefined(latestAvailableVersion) &&
          shouldRefreshApplicationRegistrationOnInstall({
            installedVersion: latestAvailableVersion,
            latestAvailableVersion: existing.latestAvailableVersion,
          });

        if (
          preventVersionDowngrade &&
          isDefined(latestAvailableVersion) &&
          !isSameOrNewerVersion
        ) {
          this.logger.log(
            `Skipping registration update for ${existing.universalIdentifier}: version ${latestAvailableVersion} is older than latest available version ${existing.latestAvailableVersion}`,
          );

          return null;
        }

        const isNewerVersion =
          isSameOrNewerVersion &&
          latestAvailableVersion !== existing.latestAvailableVersion;

        const manifestUpdateFields = buildRegistrationManifestUpdateFields({
          manifestApplication: manifest.application,
          existingGalleryImages: existing.galleryImages,
          shouldKeepRegistrationBillingPrices:
            this.applicationRegistrationBillingService.areBillingPricesManagedOnRegistration(
              existing,
            ),
        });

        // The stored logo file belongs to the previous logo path.
        const hasLogoPathChanged =
          (manifestUpdateFields.logo ?? null) !== (existing.logo ?? null);

        const updateFields = {
          name: manifest.application?.displayName ?? existing.name,
          manifest,
          ...manifestUpdateFields,
          ...(hasLogoPathChanged && { logoFileId: null }),
          ...(sourceType !== undefined && { sourceType }),
          ...(latestAvailableVersion !== undefined && {
            latestAvailableVersion,
          }),
          ...additionalFields,
        };

        // TypeORM's deep partial type cannot represent the manifest JSON column.
        const updatePayload =
          updateFields as QueryDeepPartialEntity<ApplicationRegistrationEntity>;

        // One transaction keeps the row and its variable schemas on the same manifest; partial so columns written outside this lock survive
        await this.applicationRegistrationRepository.manager.transaction(
          async (entityManager) => {
            await entityManager
              .getRepository(ApplicationRegistrationEntity)
              .update(applicationRegistrationId, updatePayload);

            if (isDefined(manifest.application?.serverVariables)) {
              await this.applicationRegistrationVariableService.syncVariableSchemas(
                applicationRegistrationId,
                manifest.application.serverVariables,
                entityManager,
              );
            }

            if (isDefined(publishedVersion)) {
              await this.applicationRegistrationVersionService.createApplicationRegistrationVersion(
                { ...publishedVersion, applicationRegistrationId },
                entityManager,
              );
            }
          },
        );

        await this.invalidateMarketplaceAppsCache();

        await this.broadcastApplicationRegistrationUpdatedById(
          applicationRegistrationId,
          registrationBeforeUpdate ?? existing,
        );

        return {
          registration: { ...existing, ...updateFields },
          isNewerVersion,
        };
      },
      `application-registration-update:${applicationRegistrationId}`,
      APPLICATION_REGISTRATION_UPDATE_LOCK_OPTIONS,
    );
  }

  async delete({
    applicationRegistrationId,
    ownerWorkspaceId,
  }: {
    applicationRegistrationId: string;
    ownerWorkspaceId: string;
  }): Promise<boolean> {
    const applicationRegistration =
      await this.applicationRegistrationLookupService.findOneByIdOrThrow({
        applicationRegistrationId,
        ownerWorkspaceId,
      });

    // Deleted explicitly: the FK cascade removes rows, not stored bytes
    try {
      await this.serverFileStorageService.deleteByApplicationRegistrationId(
        applicationRegistrationId,
      );
    } catch (error) {
      this.logger.error(
        `Failed to delete server files for registration ${applicationRegistrationId}`,
        error,
      );
    }

    const versionTarballFiles =
      await this.applicationRegistrationVersionService.findTarballFilesOfRegistration(
        applicationRegistrationId,
      );
    const registrationWithTarball =
      await this.applicationRegistrationRepository.findOneOrFail({
        where: { id: applicationRegistrationId },
        select: { id: true, tarballFile: { id: true, workspaceId: true } },
        relations: { tarballFile: true },
      });
    const files = [
      ...versionTarballFiles,
      registrationWithTarball.tarballFile,
    ].filter(isDefined);
    const tarballFiles = new Map(
      files.map(({ id, workspaceId }) => [id, workspaceId]),
    );

    for (const [fileId, workspaceId] of tarballFiles) {
      if (!isDefined(workspaceId)) {
        continue;
      }

      await this.deleteTarballFileSilently({ fileId, workspaceId });
    }

    await this.applicationRegistrationRepository.delete(
      applicationRegistrationId,
    );

    await this.invalidateMarketplaceAppsCache();

    await this.broadcastApplicationRegistrationEvent({
      type: 'deleted',
      applicationRegistration,
    });

    return true;
  }

  async deleteTarballFileSilently({
    fileId,
    workspaceId,
  }: {
    fileId: string;
    workspaceId: string;
  }): Promise<void> {
    try {
      await this.fileStorageService.deleteByFileId({
        fileId,
        workspaceId,
        fileFolder: FileFolder.AppTarball,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to delete tarball file ${fileId} of workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async rotateClientSecret({
    applicationRegistrationId,
    ownerWorkspaceId,
  }: {
    applicationRegistrationId: string;
    ownerWorkspaceId: string;
  }): Promise<string> {
    await this.applicationRegistrationLookupService.findOneByIdOrThrow({
      applicationRegistrationId,
      ownerWorkspaceId,
    });

    const { clientSecret, clientSecretHash } =
      await this.generateClientSecret();

    await this.applicationRegistrationRepository.update(
      applicationRegistrationId,
      {
        oAuthClientSecretHash: clientSecretHash,
      },
    );

    await this.invalidateMarketplaceAppsCache();

    return clientSecret;
  }

  async verifyClientSecret(
    registration: ApplicationRegistrationEntity,
    clientSecret: string,
  ): Promise<boolean> {
    if (!registration.oAuthClientSecretHash) {
      return false;
    }

    return bcrypt.compare(clientSecret, registration.oAuthClientSecretHash);
  }

  async upsertFromCatalog(
    rawParams: UpsertApplicationRegistrationFromCatalogParams,
  ): Promise<ApplicationRegistrationEntity | null> {
    if (!isValidUuid(rawParams.universalIdentifier)) {
      this.logger.warn(
        `Skipping catalog entry from package ${rawParams.sourcePackage}: universal identifier ${rawParams.universalIdentifier} is not a valid UUID`,
      );

      return null;
    }

    const params = {
      ...rawParams,
      universalIdentifier: rawParams.universalIdentifier.toLowerCase(),
    };

    const existing =
      await this.applicationRegistrationLookupService.findOneByUniversalIdentifierGlobal(
        params.universalIdentifier,
      );

    if (isVerifiedOAuthClientUniversalIdentifier(params.universalIdentifier)) {
      this.logger.warn(
        `Skipping catalog entry from package ${params.sourcePackage}: universal identifier ${params.universalIdentifier} is reserved for a verified OAuth client`,
      );

      return null;
    }

    if (
      isDefined(existing) &&
      existing.sourceType !== ApplicationRegistrationSourceType.NPM
    ) {
      this.logger.warn(
        `Skipping catalog entry from package ${params.sourcePackage}: universal identifier ${params.universalIdentifier} is registered from source ${existing.sourceType}`,
      );

      return null;
    }

    const featuredSourcePackage = MARKETPLACE_FEATURED_APPLICATIONS.find(
      ({ universalIdentifier }) =>
        universalIdentifier === params.universalIdentifier,
    )?.sourcePackage;

    const expectedSourcePackage =
      featuredSourcePackage ?? existing?.sourcePackage;

    if (
      isDefined(expectedSourcePackage) &&
      expectedSourcePackage !== params.sourcePackage
    ) {
      this.logger.warn(
        `Skipping catalog entry from package ${params.sourcePackage}: universal identifier ${params.universalIdentifier} belongs to package ${expectedSourcePackage}`,
      );

      return null;
    }

    const reservedVariableNames =
      findReservedVariableNamesInApplicationManifest(
        params.manifest.application,
      );

    if (reservedVariableNames.length > 0) {
      this.logger.warn(
        `Skipping catalog entry from package ${params.sourcePackage}: variable names are reserved: ${reservedVariableNames.join(', ')}`,
      );

      return null;
    }

    if (
      !areApplicationBillingPricesValid(
        params.manifest.application.billing?.prices,
      )
    ) {
      this.logger.warn(
        `Skipping catalog entry from package ${params.sourcePackage}: invalid or duplicated billing prices`,
      );

      return null;
    }

    if (isDefined(existing)) {
      return this.updateFromCatalog(existing, params);
    }

    return this.createFromCatalog(params, {
      isListed: isDefined(featuredSourcePackage),
    });
  }

  async upsertBundled({
    version,
    manifest,
  }: Pick<
    BundledApplication,
    'version' | 'manifest'
  >): Promise<ApplicationRegistrationEntity | null> {
    const params: UpsertApplicationRegistrationFromCatalogParams = {
      universalIdentifier: manifest.application.universalIdentifier,
      name: manifest.application.displayName,
      sourceType: ApplicationRegistrationSourceType.BUNDLED,
      sourcePackage: null,
      latestAvailableVersion: version,
      manifest,
    };

    const existing =
      await this.applicationRegistrationLookupService.findOneByUniversalIdentifierGlobal(
        params.universalIdentifier,
      );

    if (!isDefined(existing)) {
      return this.createFromCatalog(params, { isListed: true });
    }

    if (existing.sourceType !== ApplicationRegistrationSourceType.BUNDLED) {
      this.logger.warn(
        `Skipping bundled application ${params.name}: universal identifier ${params.universalIdentifier} is registered from source ${existing.sourceType}`,
      );

      return null;
    }

    return this.updateFromCatalog(existing, params);
  }

  private async updateFromCatalog(
    existing: ApplicationRegistrationEntity,
    params: UpsertApplicationRegistrationFromCatalogParams,
  ): Promise<ApplicationRegistrationEntity | null> {
    if (
      !isDefined(params.latestAvailableVersion) &&
      isDefined(existing.latestAvailableVersion)
    ) {
      this.logger.warn(
        `Skipping catalog entry from package ${params.sourcePackage}: no version for universal identifier ${params.universalIdentifier} while ${existing.latestAvailableVersion} is already known`,
      );

      return null;
    }

    const manifestUpdate = await this.updateFromManifest({
      applicationRegistrationId: existing.id,
      manifest: params.manifest,
      sourceType: params.sourceType,
      latestAvailableVersion: params.latestAvailableVersion,
      preventVersionDowngrade: true,
      registrationBeforeUpdate: existing,
      additionalFields: {
        name: params.name,
        sourcePackage: params.sourcePackage,
      },
    });

    if (!isDefined(manifestUpdate)) {
      return null;
    }

    if (manifestUpdate.isNewerVersion) {
      this.emitRegistrationPublishMetric({
        isNewRegistration: false,
        universalIdentifier: params.universalIdentifier,
        name: params.name,
        sourceType: params.sourceType,
        version: params.latestAvailableVersion,
      });

      await this.enqueueAutoUpgradeApplications(existing.id);
    }

    return manifestUpdate.registration;
  }

  private async createFromCatalog(
    params: UpsertApplicationRegistrationFromCatalogParams,
    { isListed }: { isListed: boolean },
  ): Promise<ApplicationRegistrationEntity> {
    const registration = await this.create({
      universalIdentifier: params.universalIdentifier,
      name: params.name,
      sourceType: params.sourceType,
      sourcePackage: params.sourcePackage,
      latestAvailableVersion: params.latestAvailableVersion,
      isListed,
      manifest: params.manifest,
      ...fromManifestApplicationToRegistrationFields(
        params.manifest.application,
      ),
      oAuthClientId: v4(),
      oAuthRedirectUris: [],
      oAuthScopes: [],
      ownerWorkspaceId: null,
    });

    this.emitRegistrationPublishMetric({
      isNewRegistration: true,
      universalIdentifier: params.universalIdentifier,
      name: params.name,
      sourceType: params.sourceType,
      version: params.latestAvailableVersion,
    });

    if (isDefined(params.manifest.application.serverVariables)) {
      await this.applicationRegistrationVariableService.syncVariableSchemas(
        registration.id,
        params.manifest.application.serverVariables,
      );
    }

    return registration;
  }

  async findOrCreateBuiltInRegistrationOrThrow({
    universalIdentifier,
    name,
    oAuthScopes,
  }: Pick<
    ApplicationRegistrationEntity,
    'universalIdentifier' | 'name' | 'oAuthScopes'
  >): Promise<ApplicationRegistrationEntity> {
    const existing =
      await this.applicationRegistrationLookupService.findOneByUniversalIdentifierGlobal(
        universalIdentifier,
      );

    if (isDefined(existing)) {
      return existing;
    }

    const insertResult = await this.applicationRegistrationRepository
      .createQueryBuilder()
      .insert()
      .into(ApplicationRegistrationEntity)
      .values({
        universalIdentifier,
        name,
        oAuthClientId: v4(),
        oAuthClientSecretHash: null,
        oAuthRedirectUris: [],
        oAuthScopes,
        ownerWorkspaceId: null,
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        createdByUserId: null,
      })
      .orIgnore()
      .returning('id')
      .execute();

    if (insertResult.raw.length > 0) {
      await this.invalidateMarketplaceAppsCache();
    }

    const registration =
      await this.applicationRegistrationLookupService.findOneByUniversalIdentifierGlobal(
        universalIdentifier,
      );

    if (!isDefined(registration)) {
      throw new ApplicationException(
        `Failed to create the built-in application registration ${universalIdentifier}`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    return registration;
  }

  async findManyCatalogCards(): Promise<ApplicationRegistrationCatalogCard[]> {
    const registrations = await this.applicationRegistrationRepository.find({
      select: [
        'id',
        'universalIdentifier',
        'name',
        'sourceType',
        'sourcePackage',
        'latestAvailableVersion',
        'isListed',
        'logo',
        'logoFileId',
        'description',
        'author',
        'category',
        'manifest',
      ],
      where: {
        sourceType: In([
          ApplicationRegistrationSourceType.NPM,
          ApplicationRegistrationSourceType.BUNDLED,
        ]),
      },
    });

    return registrations.map((registration) => ({
      id: registration.id,
      universalIdentifier: registration.universalIdentifier,
      name: registration.name,
      sourcePackage: registration.sourcePackage,
      isListed: registration.isListed,
      description: registration.description,
      author: getApplicationAuthorDisplayName(registration.author),
      category: registration.category,
      logoUrl:
        this.applicationRegistrationAssetUrlService.buildLogoUrl(registration),
      requiredServerVersionRange:
        registration.manifest?.application?.requiredServerVersionRange ?? null,
      hasMcpServers: isNonEmptyArray(registration.manifest?.mcpServers),
    }));
  }

  async getStats({
    applicationRegistrationId,
    ownerWorkspaceId,
    includeCreditsUsed = false,
    periodStart,
    periodEnd,
  }: {
    applicationRegistrationId: string;
    ownerWorkspaceId: string;
    includeCreditsUsed?: boolean;
    periodStart?: Date;
    periodEnd?: Date;
  }): Promise<ApplicationRegistrationStatsDTO> {
    await this.applicationRegistrationLookupService.findOneByIdOrThrow({
      applicationRegistrationId,
      ownerWorkspaceId,
    });

    return this.computeStats({
      applicationRegistrationId,
      includeCreditsUsed,
      periodStart,
      periodEnd,
    });
  }

  // Admin panel views apps across all workspaces, so ownership is not enforced.
  async getStatsGlobal({
    applicationRegistrationId,
    includeCreditsUsed = false,
    periodStart,
    periodEnd,
  }: {
    applicationRegistrationId: string;
    includeCreditsUsed?: boolean;
    periodStart?: Date;
    periodEnd?: Date;
  }): Promise<ApplicationRegistrationStatsDTO> {
    await this.findOneByIdGlobal(applicationRegistrationId);

    return this.computeStats({
      applicationRegistrationId,
      includeCreditsUsed,
      periodStart,
      periodEnd,
    });
  }

  private async computeStats({
    applicationRegistrationId,
    includeCreditsUsed,
    periodStart,
    periodEnd,
  }: {
    applicationRegistrationId: string;
    includeCreditsUsed: boolean;
    periodStart?: Date;
    periodEnd?: Date;
  }): Promise<ApplicationRegistrationStatsDTO> {
    if (
      includeCreditsUsed &&
      (!isDefined(periodStart) ||
        !isDefined(periodEnd) ||
        periodStart >= periodEnd)
    ) {
      throw new ApplicationRegistrationException(
        'Credits used requires a valid start and end date',
        ApplicationRegistrationExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Credits used requires a valid start and end date.`,
        },
      );
    }

    const rawVersionDistribution: {
      version: string;
      count: number;
      suspendedCount: number;
      autoUpdateEnabled: number;
    }[] = await this.applicationRepository
      .createQueryBuilder('application')
      .select("COALESCE(application.version, 'unknown')", 'version')
      .addSelect('COUNT(*)::int', 'count')
      .addSelect(
        'COUNT(*) FILTER (WHERE application.autoUpgrade)::int',
        'autoUpdateEnabled',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE workspace."activationStatus" = :suspendedStatus)::int`,
        'suspendedCount',
      )
      .innerJoin('application.workspace', 'workspace')
      .where(
        'application."applicationRegistrationId" = :applicationRegistrationId',
        { applicationRegistrationId },
      )
      .andWhere('application."deletedAt" IS NULL')
      .andWhere('workspace."deletedAt" IS NULL')
      .setParameter('suspendedStatus', WorkspaceActivationStatus.SUSPENDED)
      .groupBy('version')
      .orderBy('count', 'DESC')
      .getRawMany();

    const activeInstalls = rawVersionDistribution.reduce(
      (sum, entry) => sum + entry.count,
      0,
    );

    const suspendedInstalls = rawVersionDistribution.reduce(
      (sum, entry) => sum + entry.suspendedCount,
      0,
    );

    const mostInstalledVersion = rawVersionDistribution[0]?.version ?? null;
    const creditsUsedBreakdown =
      includeCreditsUsed && isDefined(periodStart) && isDefined(periodEnd)
        ? await this.getCreditsUsedBreakdown({
            applicationRegistrationId,
            periodStart,
            periodEnd,
          })
        : null;

    return {
      activeInstalls,
      creditsUsedBreakdown,
      totalCreditsUsed:
        creditsUsedBreakdown?.reduce(
          (sum, entry) => sum + entry.creditsUsed,
          0,
        ) ?? null,
      autoUpdateEnabled: rawVersionDistribution.reduce(
        (sum, entry) => sum + entry.autoUpdateEnabled,
        0,
      ),
      suspendedInstalls,
      mostInstalledVersion,
      versionDistribution: rawVersionDistribution.map((entry) => ({
        version: entry.version,
        count: entry.count,
      })),
    };
  }

  private async getCreditsUsedBreakdown({
    applicationRegistrationId,
    periodStart,
    periodEnd,
  }: {
    applicationRegistrationId: string;
    periodStart: Date;
    periodEnd: Date;
  }): Promise<CreditUsedItemDTO[] | null> {
    try {
      const [installations, billing] = await Promise.all([
        this.findInstallations({ applicationRegistrationId }),
        this.findBilling(applicationRegistrationId),
      ]);

      return await this.usageAnalyticsService.getCreditsUsedBreakdownForInstallations(
        { installations, billing, periodStart, periodEnd },
      );
    } catch (error) {
      this.logger.warn(
        `Failed to load credits used for registration ${applicationRegistrationId}`,
        error,
      );

      return null;
    }
  }

  async findInstallations({
    applicationRegistrationId,
    workspaceId,
  }: {
    applicationRegistrationId: string;
    workspaceId?: string;
  }): Promise<ApplicationInstallation[]> {
    const queryBuilder = this.applicationRepository
      .createQueryBuilder('application')
      .select('application.id', 'applicationId')
      .addSelect('application.workspaceId', 'workspaceId')
      .innerJoin('application.workspace', 'workspace')
      .where(
        'application.applicationRegistrationId = :applicationRegistrationId',
        { applicationRegistrationId },
      )
      .andWhere('workspace.deletedAt IS NULL');

    if (isDefined(workspaceId)) {
      queryBuilder.andWhere('application.workspaceId = :workspaceId', {
        workspaceId,
      });
    }

    // Ordered so identical installation lists hit the ClickHouse query cache
    return queryBuilder
      .orderBy('application.workspaceId')
      .addOrderBy('application.id')
      .getRawMany<ApplicationInstallation>();
  }

  // Reads only the jsonb path: the full manifest can be large
  async findBilling(
    applicationRegistrationId: string,
  ): Promise<ApplicationBilling | null> {
    const row = await this.applicationRegistrationRepository
      .createQueryBuilder('registration')
      .select("registration.manifest -> 'application' -> 'billing'", 'billing')
      .where('registration.id = :applicationRegistrationId', {
        applicationRegistrationId,
      })
      .getRawOne<{ billing: ApplicationBilling | null }>();

    return row?.billing ?? null;
  }

  async findBillingByApplicationRegistrationIds(
    applicationRegistrationIds: string[],
  ): Promise<Map<string, ApplicationBilling | null>> {
    if (!isNonEmptyArray(applicationRegistrationIds)) {
      return new Map();
    }

    const rows = await this.applicationRegistrationRepository
      .createQueryBuilder('registration')
      .select('registration.id', 'id')
      .addSelect(
        "registration.manifest -> 'application' -> 'billing'",
        'billing',
      )
      .where('registration.id IN (:...applicationRegistrationIds)', {
        applicationRegistrationIds,
      })
      .getRawMany<{ id: string; billing: ApplicationBilling | null }>();

    return new Map(rows.map((row) => [row.id, row.billing]));
  }

  async findOAuthClientLogoRegistrationsByIds(
    applicationRegistrationIds: string[],
  ): Promise<Map<string, OAuthClientLogoRegistration>> {
    if (!isNonEmptyArray(applicationRegistrationIds)) {
      return new Map();
    }

    const registrations = await this.applicationRegistrationRepository.find({
      select: {
        id: true,
        universalIdentifier: true,
        sourceType: true,
        ownerWorkspaceId: true,
        createdByUserId: true,
        oAuthClientSecretHash: true,
        oAuthClientId: true,
        oAuthRedirectUris: true,
      },
      where: {
        id: In(applicationRegistrationIds),
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
      },
    });

    return new Map(
      registrations.map((registration) => [registration.id, registration]),
    );
  }

  async findInstalledBillingOperationNamesByApplicationRegistrationIds(
    applicationRegistrationIds: string[],
  ): Promise<Map<string, string[]>> {
    if (!isNonEmptyArray(applicationRegistrationIds)) {
      return new Map();
    }

    const rows = await this.applicationRepository
      .createQueryBuilder('application')
      .select(
        'application."applicationRegistrationId"',
        'applicationRegistrationId',
      )
      .addSelect(
        "jsonb_object_keys(application.billing -> 'operations')",
        'operation',
      )
      .distinct(true)
      .innerJoin('application.workspace', 'workspace')
      .where(
        'application."applicationRegistrationId" IN (:...applicationRegistrationIds)',
        { applicationRegistrationIds },
      )
      .andWhere('application."deletedAt" IS NULL')
      .andWhere('workspace."deletedAt" IS NULL')
      // jsonb_object_keys throws on anything but an object
      .andWhere("jsonb_typeof(application.billing -> 'operations') = 'object'")
      .getRawMany<{ applicationRegistrationId: string; operation: string }>();

    const operationNamesByRegistrationId = new Map<string, string[]>();

    for (const { applicationRegistrationId, operation } of rows) {
      operationNamesByRegistrationId.set(applicationRegistrationId, [
        ...(operationNamesByRegistrationId.get(applicationRegistrationId) ??
          []),
        operation,
      ]);
    }

    return operationNamesByRegistrationId;
  }

  async findUniversalIdentifierAndBilling(
    applicationRegistrationId: string,
  ): Promise<{
    universalIdentifier: string;
    billing: ApplicationBilling | null;
  } | null> {
    const row = await this.applicationRegistrationRepository
      .createQueryBuilder('registration')
      .select('registration.universalIdentifier', 'universalIdentifier')
      .addSelect(
        "registration.manifest -> 'application' -> 'billing'",
        'billing',
      )
      .where('registration.id = :applicationRegistrationId', {
        applicationRegistrationId,
      })
      .getRawOne<{
        universalIdentifier: string;
        billing: ApplicationBilling | null;
      }>();

    return row ?? null;
  }

  // Admin panel only, which views apps across all workspaces, so ownership is not enforced
  async getInstalledWorkspacesGlobal(
    applicationRegistrationId: string,
    limit: number,
    offset: number,
    searchTerm?: string,
  ): Promise<ApplicationRegistrationInstalledWorkspacesDTO> {
    await this.findOneByIdGlobal(applicationRegistrationId);

    return this.computeInstalledWorkspaces(
      applicationRegistrationId,
      limit,
      offset,
      searchTerm,
    );
  }

  private async computeInstalledWorkspaces(
    applicationRegistrationId: string,
    limit: number,
    offset: number,
    searchTerm?: string,
  ): Promise<ApplicationRegistrationInstalledWorkspacesDTO> {
    const trimmedSearch = searchTerm?.trim();

    const queryBuilder = this.applicationRepository
      .createQueryBuilder('application')
      .innerJoinAndSelect('application.workspace', 'workspace')
      .where(
        'application."applicationRegistrationId" = :applicationRegistrationId',
        { applicationRegistrationId },
      )
      .andWhere('application."deletedAt" IS NULL')
      .andWhere('workspace."deletedAt" IS NULL')
      .orderBy('workspace.displayName', 'ASC')
      .addOrderBy('application.id', 'ASC')
      .skip(offset)
      .take(limit);

    if (isDefined(trimmedSearch) && trimmedSearch.length > 0) {
      queryBuilder.andWhere(
        `(workspace."displayName" ILIKE :searchTerm
          OR application."version" ILIKE :searchTerm)`,
        { searchTerm: `%${trimmedSearch}%` },
      );
    }

    const [applications, totalCount] = await queryBuilder.getManyAndCount();

    const workspaces = applications.map((application) => ({
      id: application.workspace.id,
      displayName: application.workspace.displayName ?? null,
      logo: application.workspace.logo ?? null,
      version: application.version ?? null,
    }));

    return {
      workspaces,
      totalCount,
      hasMore: offset + workspaces.length < totalCount,
    };
  }

  async findClaimable(params: {
    sourcePackage?: string;
    universalIdentifier?: string;
  }): Promise<ClaimableApplicationRegistrationDTO | null> {
    const hasPackage = isNonEmptyString(params.sourcePackage);
    const hasUniversalIdentifier = isNonEmptyString(params.universalIdentifier);

    if (hasPackage === hasUniversalIdentifier) {
      throw new ApplicationRegistrationException(
        'Provide exactly one of sourcePackage or universalIdentifier',
        ApplicationRegistrationExceptionCode.INVALID_INPUT,
      );
    }

    const where: FindOptionsWhere<ApplicationRegistrationEntity> = {
      sourceType: ApplicationRegistrationSourceType.NPM,
      ...(hasPackage
        ? { sourcePackage: params.sourcePackage }
        : { universalIdentifier: params.universalIdentifier }),
    };

    const registration = await this.applicationRegistrationRepository.findOne({
      select: APPLICATION_REGISTRATION_WITHOUT_MANIFEST_SELECT,
      where,
    });

    if (!isDefined(registration)) {
      return null;
    }

    return {
      id: registration.id,
      universalIdentifier: registration.universalIdentifier,
      name: registration.name,
      sourcePackage: registration.sourcePackage,
      logoUrl:
        this.applicationRegistrationAssetUrlService.buildLogoUrl(registration),
      description: registration.description,
      author: getApplicationAuthorDisplayName(registration.author),
      isOwned: isDefined(registration.ownerWorkspaceId),
    };
  }

  async claimOwnership(params: {
    applicationRegistrationId: string;
    claimingWorkspaceId: string;
  }): Promise<ApplicationRegistrationEntity> {
    const registration = await this.findOneByIdGlobal(
      params.applicationRegistrationId,
    );

    if (
      isDefined(registration.ownerWorkspaceId) ||
      isVerifiedOAuthClientUniversalIdentifier(registration.universalIdentifier)
    ) {
      throw new ApplicationRegistrationException(
        'Application registration is already owned by a workspace',
        ApplicationRegistrationExceptionCode.APPLICATION_REGISTRATION_ALREADY_OWNED,
      );
    }

    // Conditional update so concurrent claimers cannot overwrite each other
    const updateResult = await this.applicationRegistrationRepository.update(
      { id: registration.id, ownerWorkspaceId: IsNull() },
      { ownerWorkspaceId: params.claimingWorkspaceId },
    );

    if (updateResult.affected === 0) {
      throw new ApplicationRegistrationException(
        'Application registration is already owned by a workspace',
        ApplicationRegistrationExceptionCode.APPLICATION_REGISTRATION_ALREADY_OWNED,
      );
    }

    await this.invalidateMarketplaceAppsCache();

    const claimedRegistration =
      await this.applicationRegistrationRepository.findOneOrFail({
        where: { id: registration.id },
      });

    await this.broadcastApplicationRegistrationEvent({
      type: 'created',
      applicationRegistration: claimedRegistration,
    });

    return claimedRegistration;
  }

  async transferOwnership(params: {
    applicationRegistrationId: string;
    targetWorkspaceSubdomain: string;
    currentOwnerWorkspaceId: string;
  }): Promise<ApplicationRegistrationEntity> {
    const registration =
      await this.applicationRegistrationLookupService.findOneByIdOrThrow({
        applicationRegistrationId: params.applicationRegistrationId,
        ownerWorkspaceId: params.currentOwnerWorkspaceId,
      });

    if (await this.isWorkspaceCustomApplicationRegistration(registration.id)) {
      throw new ApplicationRegistrationException(
        'Cannot transfer the registration of a workspace custom application',
        ApplicationRegistrationExceptionCode.INVALID_INPUT,
      );
    }

    const targetWorkspace = await this.workspaceRepository.findOne({
      where: { subdomain: params.targetWorkspaceSubdomain },
    });

    if (!isDefined(targetWorkspace)) {
      throw new ApplicationRegistrationException(
        `No workspace found with subdomain "${params.targetWorkspaceSubdomain}"`,
        ApplicationRegistrationExceptionCode.APPLICATION_REGISTRATION_NOT_FOUND,
      );
    }

    if (targetWorkspace.id === params.currentOwnerWorkspaceId) {
      throw new ApplicationRegistrationException(
        'Cannot transfer ownership to the same workspace',
        ApplicationRegistrationExceptionCode.INVALID_INPUT,
      );
    }

    await this.applicationRegistrationRepository.update(registration.id, {
      ownerWorkspaceId: targetWorkspace.id,
    });

    await this.invalidateMarketplaceAppsCache();

    const transferredRegistration =
      await this.applicationRegistrationRepository.findOneOrFail({
        where: { id: registration.id },
      });

    await this.broadcastApplicationRegistrationEvent({
      type: 'deleted',
      applicationRegistration: registration,
    });

    await this.broadcastApplicationRegistrationEvent({
      type: 'created',
      applicationRegistration: transferredRegistration,
    });

    return transferredRegistration;
  }

  async isWorkspaceCustomApplicationRegistration(
    applicationRegistrationId: string,
  ): Promise<boolean> {
    return this.workspaceRepository.exists({
      where: { workspaceCustomApplication: { applicationRegistrationId } },
      withDeleted: true,
    });
  }

  private async generateClientSecret(): Promise<{
    clientSecret: string;
    clientSecretHash: string;
  }> {
    const clientSecret = crypto.randomBytes(32).toString('hex');
    const clientSecretHash = await bcrypt.hash(
      clientSecret,
      BCRYPT_SALT_ROUNDS,
    );

    return { clientSecret, clientSecretHash };
  }

  private validateRedirectUris(uris: string[]): void {
    for (const uri of uris) {
      const result = validateRedirectUri(uri);

      if (!result.valid) {
        throw new ApplicationRegistrationException(
          result.reason,
          ApplicationRegistrationExceptionCode.INVALID_REDIRECT_URI,
        );
      }
    }
  }

  private validateScopes(scopes: string[]): void {
    const validScopes: readonly string[] = ALL_OAUTH_SCOPES;
    const invalidScopes = scopes.filter(
      (scope) => !validScopes.includes(scope),
    );

    if (invalidScopes.length > 0) {
      throw new ApplicationRegistrationException(
        `Invalid scopes: ${invalidScopes.join(', ')}`,
        ApplicationRegistrationExceptionCode.INVALID_SCOPE,
      );
    }
  }
}
