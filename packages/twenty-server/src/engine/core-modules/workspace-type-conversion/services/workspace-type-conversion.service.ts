import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { MEMBER_ROLE_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { PostgresAdvisoryLockService } from 'src/database/typeorm/postgres-advisory-lock.service';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApiKeyService } from 'src/engine/core-modules/api-key/services/api-key.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { assertPlanIsSellableOrThrow } from 'src/engine/core-modules/billing/utils/assert-plan-is-sellable-or-throw.util';
import { getBaseProductSubscriptionItemOrThrow } from 'src/engine/core-modules/billing/utils/get-base-product-subscription-item-or-throw.util';
import { getSellablePlanKeys } from 'src/engine/core-modules/billing/utils/get-sellable-plan-keys.util';
import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { WORKSPACE_TYPE_CONVERTED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/workspace/workspace-type-converted';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type WorkspaceTypeConversionEligibilityDTO } from 'src/engine/core-modules/workspace-type-conversion/dtos/workspace-type-conversion-eligibility.dto';
import { WorkspaceTypeConversionEligibilityService } from 'src/engine/core-modules/workspace-type-conversion/services/workspace-type-conversion-eligibility.service';
import { getWorkspaceTypeConversionLockName } from 'src/engine/core-modules/workspace-type-conversion/utils/get-workspace-type-conversion-lock-name.util';
import { WorkspaceType } from 'src/engine/core-modules/workspace/types/workspace-type.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  WorkspaceException,
  WorkspaceExceptionCode,
} from 'src/engine/core-modules/workspace/workspace.exception';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { fromCreateRoleTargetInputToFlatRoleTargetToCreate } from 'src/engine/metadata-modules/role-target/utils/from-create-role-target-input-to-flat-role-target-to-create.util';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/app-developer-role-universal-identifier.constant';
import { RoleService } from 'src/engine/metadata-modules/role/role.service';
import { WorkspaceActivationRoleService } from 'src/engine/metadata-modules/role/services/workspace-activation-role.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class WorkspaceTypeConversionService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly postgresAdvisoryLockService: PostgresAdvisoryLockService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly eventLogEmitterService: EventLogEmitterService,
    private readonly workspaceTypeConversionEligibilityService: WorkspaceTypeConversionEligibilityService,
    private readonly billingSubscriptionService: BillingSubscriptionService,
    private readonly billingSubscriptionUpdateService: BillingSubscriptionUpdateService,
    private readonly apiKeyService: ApiKeyService,
    private readonly applicationService: ApplicationService,
    private readonly roleService: RoleService,
    private readonly workspaceActivationRoleService: WorkspaceActivationRoleService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async getEligibility(
    workspaceId: string,
  ): Promise<WorkspaceTypeConversionEligibilityDTO> {
    this.assertConversionIsEnabledOrThrow();

    const currentWorkspaceType =
      await this.findWorkspaceTypeOrThrow(workspaceId);

    const blockers =
      await this.workspaceTypeConversionEligibilityService.findBlockers({
        workspaceId,
        targetWorkspaceType:
          currentWorkspaceType === WorkspaceType.APP_DEVELOPER
            ? WorkspaceType.CRM
            : WorkspaceType.APP_DEVELOPER,
      });

    return { canConvert: blockers.length === 0, blockers };
  }

  async convertToAppDeveloper({
    workspaceId,
    userId,
  }: {
    workspaceId: string;
    userId: string;
  }): Promise<void> {
    this.assertConversionIsEnabledOrThrow();

    await this.withConversionLock(workspaceId, async () => {
      await this.assertNoBlockerOrThrow({
        workspaceId,
        targetWorkspaceType: WorkspaceType.APP_DEVELOPER,
      });
      await this.billingSubscriptionUpdateService.assertPlanIsAvailableForWorkspaceTypeConversionOrThrow(
        { workspaceId, targetPlanKey: BillingPlanKey.APP_DEVELOPER },
      );

      const previousPlanKey = await this.findCurrentPlanKey(workspaceId);

      await this.restrictWorkspace(workspaceId);

      await this.billingSubscriptionUpdateService.changePlanForWorkspaceTypeConversion(
        { workspaceId, targetPlanKey: BillingPlanKey.APP_DEVELOPER },
      );

      this.emitConvertedEvent({
        workspaceId,
        userId,
        workspaceType: WorkspaceType.APP_DEVELOPER,
        previousPlanKey,
      });
    });
  }

  async convertToCrm({
    workspaceId,
    userId,
    planKey,
  }: {
    workspaceId: string;
    userId: string;
    planKey: BillingPlanKey;
  }): Promise<void> {
    this.assertConversionIsEnabledOrThrow();

    await this.withConversionLock(workspaceId, async () => {
      if (
        (await this.findWorkspaceTypeOrThrow(workspaceId)) !==
        WorkspaceType.APP_DEVELOPER
      ) {
        throw new WorkspaceException(
          `Workspace ${workspaceId} is not a developer workspace`,
          WorkspaceExceptionCode.WORKSPACE_TYPE_CONVERSION_NOT_ELIGIBLE,
        );
      }

      assertPlanIsSellableOrThrow({
        planKey,
        sellablePlanKeys: getSellablePlanKeys(
          this.twentyConfigService.get('BILLING_PLANS'),
        ),
      });
      await this.assertNoBlockerOrThrow({
        workspaceId,
        targetWorkspaceType: WorkspaceType.CRM,
      });
      await this.billingSubscriptionUpdateService.assertPlanIsAvailableForWorkspaceTypeConversionOrThrow(
        { workspaceId, targetPlanKey: planKey },
      );

      const previousPlanKey = await this.findCurrentPlanKey(workspaceId);

      await this.billingSubscriptionUpdateService.changePlanForWorkspaceTypeConversion(
        { workspaceId, targetPlanKey: planKey },
      );
      await this.assertSubscriptionIsPaidOrThrow(workspaceId);

      await this.unlockWorkspace(workspaceId);

      this.emitConvertedEvent({
        workspaceId,
        userId,
        workspaceType: WorkspaceType.CRM,
        previousPlanKey,
      });
    });
  }

  private async restrictWorkspace(workspaceId: string): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const appDeveloperRoleId =
      await this.workspaceActivationRoleService.findOrCreateAppDeveloperRoleOrThrow(
        { workspaceId, workspaceCustomFlatApplication },
      );

    await this.assignRoleToEveryUserWorkspace({
      workspaceId,
      roleId: appDeveloperRoleId,
      workspaceCustomFlatApplication,
    });
    await this.revokeActiveApiKeys({
      workspaceId,
      keptRoleId: appDeveloperRoleId,
    });
    await this.updateWorkspace(workspaceId, {
      type: WorkspaceType.APP_DEVELOPER,
      defaultRoleId: appDeveloperRoleId,
    });
  }

  private async unlockWorkspace(workspaceId: string): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { flatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatRoleMaps'] },
      );

    const [adminRole, memberRole, appDeveloperRole] = [
      ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
      MEMBER_ROLE_UNIVERSAL_IDENTIFIER,
      APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
    ].map((universalIdentifier) =>
      findFlatEntityByUniversalIdentifier({
        universalIdentifier,
        flatEntityMaps: flatRoleMaps,
      }),
    );

    if (!isDefined(adminRole)) {
      throw new WorkspaceException(
        `Workspace ${workspaceId} has no Admin role to convert back to`,
        WorkspaceExceptionCode.WORKSPACE_TYPE_CONVERSION_NOT_ELIGIBLE,
      );
    }

    await this.revokeActiveApiKeys({ workspaceId });
    await this.assignRoleToEveryUserWorkspace({
      workspaceId,
      roleId: adminRole.id,
      workspaceCustomFlatApplication,
    });
    await this.updateWorkspace(workspaceId, {
      defaultRoleId: memberRole?.id ?? adminRole.id,
    });

    if (isDefined(appDeveloperRole)) {
      await this.roleService.deleteManyRoles({
        ids: [appDeveloperRole.id],
        workspaceId,
        isSystemBuild: true,
      });
    }

    await this.updateWorkspace(workspaceId, { type: WorkspaceType.CRM });
  }

  private async assignRoleToEveryUserWorkspace({
    workspaceId,
    roleId,
    workspaceCustomFlatApplication,
  }: {
    workspaceId: string;
    roleId: string;
    workspaceCustomFlatApplication: FlatApplication;
  }): Promise<void> {
    const [userWorkspaces, flatMaps] = await Promise.all([
      this.userWorkspaceRepository.find({
        select: ['id'],
        where: { workspaceId },
      }),
      this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps({
        workspaceId,
        flatMapsKeys: [
          'flatRoleTargetMaps',
          'flatRoleMaps',
          'flatAgentMaps',
          'flatWebhookMaps',
        ],
      }),
    ]);

    const roleTargetOperations = userWorkspaces
      .filter(
        ({ id }) =>
          findFlatRoleTargetFromForeignKey({
            flatRoleTargetMaps: flatMaps.flatRoleTargetMaps,
            targetMetadataForeignKey: 'userWorkspaceId',
            targetId: id,
          })?.roleId !== roleId,
      )
      .map(({ id }) =>
        fromCreateRoleTargetInputToFlatRoleTargetToCreate({
          createRoleTargetInput: {
            roleId,
            targetId: id,
            targetMetadataForeignKey: 'userWorkspaceId',
          },
          workspaceId,
          flatApplication: workspaceCustomFlatApplication,
          ...flatMaps,
        }),
      );

    if (roleTargetOperations.length === 0) {
      return;
    }

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            roleTarget: {
              flatEntityToCreate: roleTargetOperations.map(
                ({ flatRoleTargetToCreate }) => flatRoleTargetToCreate,
              ),
              flatEntityToDelete: roleTargetOperations.flatMap(
                ({ flatRoleTargetsToDelete }) => flatRoleTargetsToDelete,
              ),
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while reassigning workspace members',
      );
    }
  }

  private async revokeActiveApiKeys({
    workspaceId,
    keptRoleId,
  }: {
    workspaceId: string;
    keptRoleId?: string;
  }): Promise<void> {
    const [activeApiKeys, { flatRoleTargetMaps }] = await Promise.all([
      this.apiKeyService.findActiveByWorkspaceId(workspaceId),
      this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps({
        workspaceId,
        flatMapsKeys: ['flatRoleTargetMaps'],
      }),
    ]);

    const apiKeysToRevoke = activeApiKeys.filter(
      ({ id }) =>
        !isDefined(keptRoleId) ||
        findFlatRoleTargetFromForeignKey({
          flatRoleTargetMaps,
          targetMetadataForeignKey: 'apiKeyId',
          targetId: id,
        })?.roleId !== keptRoleId,
    );

    for (const { id } of apiKeysToRevoke) {
      await this.apiKeyService.revoke(id, workspaceId);
    }
  }

  private async updateWorkspace(
    workspaceId: string,
    update: Partial<Pick<WorkspaceEntity, 'type' | 'defaultRoleId'>>,
  ): Promise<void> {
    await this.workspaceRepository.update(workspaceId, update);
    await this.coreEntityCacheService.invalidate(
      'workspaceEntity',
      workspaceId,
    );
  }

  private async findWorkspaceTypeOrThrow(
    workspaceId: string,
  ): Promise<WorkspaceType> {
    const { type } = await this.workspaceRepository.findOneOrFail({
      select: ['id', 'type'],
      where: { id: workspaceId },
    });

    return type;
  }

  private async findCurrentPlanKey(
    workspaceId: string,
  ): Promise<BillingPlanKey | undefined> {
    const billingSubscription =
      await this.billingSubscriptionService.getCurrentBillingSubscriptionOrThrow(
        { workspaceId },
      );

    return getBaseProductSubscriptionItemOrThrow(billingSubscription)
      .billingProduct?.metadata.planKey;
  }

  private async assertSubscriptionIsPaidOrThrow(
    workspaceId: string,
  ): Promise<void> {
    const { status } =
      await this.billingSubscriptionService.getCurrentBillingSubscriptionOrThrow(
        { workspaceId },
      );

    if (
      status !== SubscriptionStatus.Active &&
      status !== SubscriptionStatus.Trialing
    ) {
      throw new BillingException(
        `Subscription of workspace ${workspaceId} is ${status} after the plan change`,
        BillingExceptionCode.BILLING_UPGRADE_INVOICE_PAYMENT_FAILED,
      );
    }
  }

  private async assertNoBlockerOrThrow({
    workspaceId,
    targetWorkspaceType,
  }: {
    workspaceId: string;
    targetWorkspaceType: WorkspaceType;
  }): Promise<void> {
    const blockers =
      await this.workspaceTypeConversionEligibilityService.findBlockers({
        workspaceId,
        targetWorkspaceType,
      });

    if (blockers.length > 0) {
      throw new WorkspaceException(
        `Workspace ${workspaceId} cannot be converted to ${targetWorkspaceType}: ${blockers.join(', ')}`,
        WorkspaceExceptionCode.WORKSPACE_TYPE_CONVERSION_NOT_ELIGIBLE,
      );
    }
  }

  private assertConversionIsEnabledOrThrow(): void {
    if (
      !this.twentyConfigService.isBillingEnabled() ||
      !this.twentyConfigService.get('IS_APP_DEVELOPER_WORKSPACE_ENABLED')
    ) {
      throw new WorkspaceException(
        'Developer workspaces are not enabled',
        WorkspaceExceptionCode.ENVIRONMENT_VAR_NOT_ENABLED,
      );
    }
  }

  private async withConversionLock(
    workspaceId: string,
    convert: () => Promise<void>,
  ): Promise<void> {
    const { acquired } = await this.postgresAdvisoryLockService.tryWithLock(
      getWorkspaceTypeConversionLockName(workspaceId),
      convert,
    );

    if (!acquired) {
      throw new WorkspaceException(
        `Workspace ${workspaceId} is already being converted`,
        WorkspaceExceptionCode.WORKSPACE_TYPE_CONVERSION_IN_PROGRESS,
      );
    }
  }

  private emitConvertedEvent({
    workspaceId,
    userId,
    workspaceType,
    previousPlanKey,
  }: {
    workspaceId: string;
    userId: string;
    workspaceType: WorkspaceType;
    previousPlanKey: BillingPlanKey | undefined;
  }): void {
    void this.eventLogEmitterService
      .createContext({ workspaceId, userId })
      .insertWorkspaceEvent(WORKSPACE_TYPE_CONVERTED_EVENT, {
        workspaceType,
        previousPlanKey,
      });
  }
}
