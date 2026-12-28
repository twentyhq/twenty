/* @license Enterprise */

import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

import {
  MAX_APPLICATION_BILLING_OPERATION_CREDITS_PER_UNIT_MICRO,
  USAGE_OPERATION_TYPES,
  type UsageOperationTypeValue,
} from 'twenty-shared/application';

// Capped so a compromised or buggy app can't drain credits in one request
export const MAX_CREDITS_USED_MICRO_PER_CHARGE =
  MAX_APPLICATION_BILLING_OPERATION_CREDITS_PER_UNIT_MICRO;
const MAX_QUANTITY_PER_CHARGE = 10_000;

export class ChargeDto {
  // Omitted, the amount the application accepted for `operation` at install is charged per unit.
  // Only undefined skips validation: JSON turns NaN into null, which must stay refused
  @ValidateIf((_charge, creditsUsedMicro) => creditsUsedMicro !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_CREDITS_USED_MICRO_PER_CHARGE)
  creditsUsedMicro?: number;

  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY_PER_CHARGE)
  quantity!: number;

  // Declared in the manifest's `billing.operations`; the server resolves its category and label
  @IsOptional()
  @IsString()
  operation?: string;

  // Restricted so platform-raised categories cannot be charged; omitted, the charge lands in APP_OPERATION
  @IsOptional()
  @IsIn(USAGE_OPERATION_TYPES)
  operationType?: UsageOperationTypeValue;

  @IsOptional()
  @IsString()
  resourceContext?: string;

  // Webhook and cron runs carry no triggering person on the token, so the app names who the spend belongs to
  @IsOptional()
  @IsUUID()
  userWorkspaceId?: string;
}
