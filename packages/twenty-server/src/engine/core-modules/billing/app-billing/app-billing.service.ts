/* @license Enterprise */

import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  DEFAULT_APP_USAGE_OPERATION_TYPE,
  isUsageOperationTypeValue,
  type UsageOperationTypeValue,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { type Repository } from 'typeorm';

import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { findApplicationBillingOperationAmount } from 'src/engine/core-modules/application/utils/find-application-billing-operation-amount.util';
import {
  type ChargeDto,
  MAX_CREDITS_USED_MICRO_PER_CHARGE,
} from 'src/engine/core-modules/billing/app-billing/dtos/charge.dto';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UsageLimitQuotaService } from 'src/engine/core-modules/usage-limit/services/usage-limit-quota.service';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type AppChargeableOperationType =
  (typeof UsageOperationType)[UsageOperationTypeValue];

// Apps send a quantity, never a unit, so the platform names what it counts.
// Keyed on the app-facing vocabulary so a new USAGE_OPERATION_TYPES value fails to compile until it has a unit
const USAGE_UNIT_BY_OPERATION_TYPE: Record<
  AppChargeableOperationType,
  UsageUnit
> = {
  [UsageOperationType.AI_CHAT_TOKEN]: UsageUnit.TOKEN,
  [UsageOperationType.AI_WORKFLOW_TOKEN]: UsageUnit.TOKEN,
  [UsageOperationType.WORKFLOW_EXECUTION]: UsageUnit.INVOCATION,
  [UsageOperationType.CODE_EXECUTION]: UsageUnit.INVOCATION,
  [UsageOperationType.WEB_SEARCH]: UsageUnit.INVOCATION,
  [UsageOperationType.CALL_RECORDING]: UsageUnit.MINUTE,
  [UsageOperationType.EMAIL_SEND]: UsageUnit.INVOCATION,
  [UsageOperationType.APP_OPERATION]: UsageUnit.INVOCATION,
};

// workspaceId and applicationId come from the token, never the body, so an app can't charge another workspace or pose as another app
@Injectable()
export class AppBillingService {
  private readonly logger = new Logger(AppBillingService.name);

  constructor(
    private readonly usageLimitQuotaService: UsageLimitQuotaService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
  ) {}

  async emitChargeEvent(params: {
    workspaceId: string;
    applicationId: string;
    userWorkspaceId?: string | null;
    charge: ChargeDto;
  }): Promise<void> {
    const { workspaceId, applicationId, userWorkspaceId, charge } = params;

    const [{ operationType, creditsUsedMicro }, attributedUserWorkspaceId] =
      await Promise.all([
        this.resolveOperationTypeAndCredits({
          workspaceId,
          applicationId,
          charge,
        }),
        userWorkspaceId ??
          this.findWorkspaceScopedUserWorkspaceId({
            workspaceId,
            userWorkspaceId: charge.userWorkspaceId,
          }),
      ]);

    const unit = USAGE_UNIT_BY_OPERATION_TYPE[operationType];

    this.logger.log(
      `App charge from applicationId=${applicationId} workspaceId=${workspaceId}: ` +
        `${creditsUsedMicro} micro-credits (${charge.quantity} ${unit}, ${operationType})`,
    );

    await this.usageLimitQuotaService.charge({
      workspaceId,
      events: [
        {
          resourceType: UsageResourceType.APP,
          operationType,
          creditsUsedMicro,
          quantity: charge.quantity,
          unit,
          resourceId: applicationId,
          resourceContext: charge.operation ?? charge.resourceContext ?? null,
          spenders: {
            userWorkspaceId: attributedUserWorkspaceId,
            applicationId,
          },
        },
      ],
    });
  }

  private async resolveOperationTypeAndCredits({
    workspaceId,
    applicationId,
    charge,
  }: {
    workspaceId: string;
    applicationId: string;
    charge: ChargeDto;
  }): Promise<{
    operationType: AppChargeableOperationType;
    creditsUsedMicro: number;
  }> {
    if (!isDefined(charge.operation)) {
      return {
        operationType:
          UsageOperationType[
            charge.operationType ?? DEFAULT_APP_USAGE_OPERATION_TYPE
          ],
        creditsUsedMicro: this.getSentCreditsUsedMicroOrThrow(charge),
      };
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const application = findActiveFlatApplicationById(
      flatApplicationMaps,
      applicationId,
    );
    // Undefined until the upgrade that adds the column has run.
    const billableOperations = application?.billing?.operations ?? {};
    // Own-property only: `constructor` or `__proto__` would resolve to inherited values and charge under no category
    const billableOperation = Object.prototype.hasOwnProperty.call(
      billableOperations,
      charge.operation,
    )
      ? billableOperations[charge.operation]
      : undefined;

    if (!isDefined(billableOperation)) {
      throw new BadRequestException(
        `Application declares no billable operation named "${charge.operation}".`,
      );
    }

    const declaredOperationType =
      billableOperation.operationType ?? DEFAULT_APP_USAGE_OPERATION_TYPE;

    // jsonb is untrusted: an unknown value would record a row with no category or unit,
    // and a platform-only value like SUBSCRIPTION would bypass ChargeDto's @IsIn
    if (!isUsageOperationTypeValue(declaredOperationType)) {
      throw new BadRequestException(
        `Billable operation "${charge.operation}" declares an unknown operationType.`,
      );
    }

    const acceptedAmount = findApplicationBillingOperationAmount({
      billingOperationAmounts: application?.acceptedBillingOperationAmounts,
      operation: charge.operation,
    });

    return {
      // Indexing by the manifest literal makes a drifted USAGE_OPERATION_TYPES value fail to compile
      operationType: UsageOperationType[declaredOperationType],
      // The amount accepted at install wins over whatever the application sends
      creditsUsedMicro: isDefined(acceptedAmount)
        ? this.computeAcceptedCreditsUsedMicroOrThrow({
            creditsPerUnitMicro: acceptedAmount.creditsPerUnitMicro,
            charge,
          })
        : this.getSentCreditsUsedMicroOrThrow(charge),
    };
  }

  private getSentCreditsUsedMicroOrThrow(charge: ChargeDto): number {
    if (!isDefined(charge.creditsUsedMicro)) {
      throw new BadRequestException(
        isDefined(charge.operation)
          ? `Billable operation "${charge.operation}" has no amount set: send creditsUsedMicro.`
          : 'creditsUsedMicro is required when no operation is given.',
      );
    }

    return charge.creditsUsedMicro;
  }

  private computeAcceptedCreditsUsedMicroOrThrow({
    creditsPerUnitMicro,
    charge,
  }: {
    creditsPerUnitMicro: number;
    charge: ChargeDto;
  }): number {
    const creditsUsedMicro = creditsPerUnitMicro * charge.quantity;

    if (creditsUsedMicro > MAX_CREDITS_USED_MICRO_PER_CHARGE) {
      throw new BadRequestException(
        `Billable operation "${charge.operation}" exceeds the maximum credits of a single charge.`,
      );
    }

    return creditsUsedMicro;
  }

  // Scoped to the token's workspace so an app cannot attribute spend outside it
  private async findWorkspaceScopedUserWorkspaceId({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId?: string;
  }): Promise<string | null> {
    if (!isDefined(userWorkspaceId)) {
      return null;
    }

    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: { id: userWorkspaceId, workspaceId },
      select: { id: true },
    });

    return userWorkspace?.id ?? null;
  }
}
