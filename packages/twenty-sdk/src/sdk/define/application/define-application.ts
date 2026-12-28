import { isNonEmptyString } from '@sniptt/guards';
import {
  APPLICATION_BILLING_PRICE_CURRENCIES,
  APPLICATION_BILLING_PRICE_PERIODS,
  APPLICATION_BILLING_PRICE_TYPES,
  APPLICATION_BILLING_PRICE_UNITS,
  APPLICATION_CATEGORIES,
  APPLICATION_VARIABLE_SCOPES,
  isApplicationBillingPriceAmount,
  isApplicationBillingPriceCurrency,
  isApplicationBillingPricePeriod,
  isApplicationBillingPriceType,
  isApplicationBillingPriceUnit,
  isApplicationVariableScope,
  isKnownApplicationCategory,
  isRecurringChargePeriod,
  isRecurringChargeUnit,
  isUsageOperationTypeValue,
  MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS,
  MAX_RECURRING_CHARGE_MICRO_CREDITS_PER_UNIT,
  RECURRING_CHARGE_PERIODS,
  RECURRING_CHARGE_UNITS,
  USAGE_OPERATION_TYPES,
} from 'twenty-shared/application';
import {
  MAX_ALLOWED_IFRAME_ORIGINS,
  MAX_ALLOWED_OUTBOUND_HOSTS,
} from 'twenty-shared/constants';
import { FieldMetadataType } from 'twenty-shared/types';
import {
  isDefined,
  isNonEmptyArray,
  isValidOutboundHostPattern,
  isValidUuid,
  normalizeIframeOrigin,
} from 'twenty-shared/utils';

import { type ApplicationConfig } from '@/sdk/define/application/application-config';
import { normalizeApplicationAssets } from '@/sdk/define/application/utils/normalize-application-assets';
import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';

export const defineApplication: DefineEntity<ApplicationConfig> = (config) => {
  const errors = [];
  const warnings = [];

  if (!config.universalIdentifier) {
    errors.push('Application must have a universalIdentifier');
  }

  if (!config.displayName || config.displayName.length === 0) {
    errors.push('Application must have a non empty display name');
  }

  for (const [variableName, variable] of Object.entries(
    config.applicationVariables ?? {},
  )) {
    const requiresOptions =
      variable.type === FieldMetadataType.SELECT ||
      variable.type === FieldMetadataType.MULTI_SELECT;

    if (requiresOptions && !isNonEmptyArray(variable.options)) {
      errors.push(
        `Application variable "${variableName}" of type ${variable.type} must define non-empty options`,
      );
    }

    if (variable.isRequired && variable.isDeprecated) {
      warnings.push(
        `Application variable "${variableName}" is both required and deprecated. \`isDeprecated\` wins: the variable is excluded from the application configuration check.`,
      );
    }

    if (
      isDefined(variable.scope) &&
      !isApplicationVariableScope(variable.scope)
    ) {
      errors.push(
        `Application variable "${variableName}" must have a known scope (${APPLICATION_VARIABLE_SCOPES.join(
          ', ',
        )})`,
      );
    }
  }

  const billableOperations = config.billing?.operations ?? {};
  const recurringCharges = config.billing?.recurring ?? {};

  for (const [operationName, billableOperation] of Object.entries(
    billableOperations,
  )) {
    if (!isDefined(billableOperation)) {
      continue;
    }

    if (
      isDefined(billableOperation.operationType) &&
      !isUsageOperationTypeValue(billableOperation.operationType)
    ) {
      errors.push(
        `Billable operation "${operationName}" must map to a known operationType (${USAGE_OPERATION_TYPES.join(
          ', ',
        )})`,
      );
    }

    if (!isNonEmptyString(billableOperation.label)) {
      errors.push(
        `Billable operation "${operationName}" must have a non empty label`,
      );
    }

    if (
      isDefined(billableOperation.icon) &&
      !isNonEmptyString(billableOperation.icon)
    ) {
      errors.push(
        `Billable operation "${operationName}" must have a non empty icon when set`,
      );
    }
  }

  for (const [chargeName, recurringCharge] of Object.entries(
    recurringCharges,
  )) {
    if (!isDefined(recurringCharge)) {
      continue;
    }

    if (!isRecurringChargePeriod(recurringCharge.period)) {
      errors.push(
        `Recurring charge "${chargeName}" must have a known period (${RECURRING_CHARGE_PERIODS.join(
          ', ',
        )})`,
      );
    }

    if (
      isDefined(recurringCharge.per) &&
      !isRecurringChargeUnit(recurringCharge.per)
    ) {
      errors.push(
        `Recurring charge "${chargeName}" must be charged per a known unit (${RECURRING_CHARGE_UNITS.join(
          ', ',
        )}) or omit \`per\` for a flat fee`,
      );
    }

    if (
      !Number.isSafeInteger(recurringCharge.amountMicroCredits) ||
      recurringCharge.amountMicroCredits <= 0
    ) {
      errors.push(
        `Recurring charge "${chargeName}" must have a positive integer amountMicroCredits`,
      );
    } else if (
      recurringCharge.amountMicroCredits >
      MAX_RECURRING_CHARGE_MICRO_CREDITS_PER_UNIT
    ) {
      errors.push(
        `Recurring charge "${chargeName}" exceeds the maximum amountMicroCredits of ${MAX_RECURRING_CHARGE_MICRO_CREDITS_PER_UNIT}. A per-member charge declares the rate per member, not the total.`,
      );
    }

    if (!isNonEmptyString(recurringCharge.label)) {
      errors.push(
        `Recurring charge "${chargeName}" must have a non empty label`,
      );
    }

    // Both land in the same per-application usage breakdown, keyed by name.
    if (Object.prototype.hasOwnProperty.call(billableOperations, chargeName)) {
      errors.push(
        `"${chargeName}" is declared both as a recurring charge and as a billable operation. Give them distinct names.`,
      );
    }
  }

  if (Object.values(recurringCharges).some(isDefined)) {
    warnings.push(
      '`billing.recurring` is no longer charged. Declare `billing.prices` instead.',
    );
  }

  (config.billing?.prices ?? []).forEach((price, index) => {
    const priceName = `billing.prices[${index}]`;

    if (!isNonEmptyString(price.universalIdentifier)) {
      errors.push(`${priceName} must have a universalIdentifier`);
    }

    if (!isNonEmptyString(price.label)) {
      errors.push(`${priceName} must have a non empty label`);
    }

    if (isDefined(price.description) && !isNonEmptyString(price.description)) {
      errors.push(`${priceName} must have a non empty description when set`);
    }

    if (!isApplicationBillingPriceType(price.type)) {
      errors.push(
        `${priceName} must have a known type (${APPLICATION_BILLING_PRICE_TYPES.join(
          ', ',
        )})`,
      );
    }

    if (!isApplicationBillingPricePeriod(price.billingPeriod)) {
      errors.push(
        `${priceName} must have a known billingPeriod (${APPLICATION_BILLING_PRICE_PERIODS.join(
          ', ',
        )})`,
      );
    }

    if (!isApplicationBillingPriceAmount(price.amountCents)) {
      errors.push(
        `${priceName} must have a positive integer amountCents of at most ${MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS}`,
      );
    }

    if (
      isDefined(price.currency) &&
      !isApplicationBillingPriceCurrency(price.currency)
    ) {
      errors.push(
        `${priceName} must be priced in a supported currency (${APPLICATION_BILLING_PRICE_CURRENCIES.join(
          ', ',
        )}) or omit \`currency\``,
      );
    }

    if (isDefined(price.per) && !isApplicationBillingPriceUnit(price.per)) {
      errors.push(
        `${priceName} must be billed per a known unit (${APPLICATION_BILLING_PRICE_UNITS.join(
          ', ',
        )}) or omit \`per\` for a flat fee`,
      );
    }
  });

  for (const [variableName, variable] of Object.entries(
    config.serverVariables ?? {},
  )) {
    if (variable.isRequired && variable.isDeprecated) {
      warnings.push(
        `Server variable "${variableName}" is both required and deprecated. \`isDeprecated\` wins: the variable is excluded from the application configuration check.`,
      );
    }
  }

  const requestedIframeMediaPermissions =
    config.requestedIframeMediaPermissions ?? [];

  if (requestedIframeMediaPermissions.length > MAX_ALLOWED_IFRAME_ORIGINS) {
    errors.push(
      `An application can request iframe media access for up to ${MAX_ALLOWED_IFRAME_ORIGINS} origins`,
    );
  }

  const requestedIframeMediaOrigins = new Set<string>();

  for (const permission of requestedIframeMediaPermissions) {
    if (
      normalizeIframeOrigin(permission.origin, { isHttpsOnly: true }) !==
      permission.origin
    ) {
      errors.push(
        `Requested iframe media origin "${permission.origin}" must be an exact HTTPS origin, such as https://example.com`,
      );
    }

    if (!permission.microphone && !permission.camera) {
      errors.push(
        `Requested iframe media origin "${permission.origin}" must allow the microphone, the camera, or both`,
      );
    }

    if (requestedIframeMediaOrigins.has(permission.origin)) {
      errors.push(
        `Requested iframe media origin "${permission.origin}" is declared more than once`,
      );
    }

    requestedIframeMediaOrigins.add(permission.origin);
  }

  const allowedOutboundHosts = config.allowedOutboundHosts ?? [];

  if (allowedOutboundHosts.length > MAX_ALLOWED_OUTBOUND_HOSTS) {
    errors.push(
      `An application can declare up to ${MAX_ALLOWED_OUTBOUND_HOSTS} allowed outbound hosts`,
    );
  }

  for (const allowedOutboundHost of new Set(allowedOutboundHosts)) {
    if (!isValidOutboundHostPattern(allowedOutboundHost)) {
      errors.push(
        `Allowed outbound host "${allowedOutboundHost}" must be a lowercase hostname, such as api.example.com, or *. followed by one`,
      );
    }
  }

  const requiredApplicationUniversalIdentifiers = new Set<string>();

  for (const requiredApplication of config.requiredApplications ?? []) {
    const { universalIdentifier, versionRange } = requiredApplication;

    if (!isValidUuid(universalIdentifier)) {
      errors.push(
        `Required application "${universalIdentifier}" must be identified by a UUID`,
      );
    }

    if (universalIdentifier === config.universalIdentifier) {
      errors.push('Application cannot require itself');
    }

    if (requiredApplicationUniversalIdentifiers.has(universalIdentifier)) {
      errors.push(
        `Required application "${universalIdentifier}" is declared more than once`,
      );
    }

    if (!isNonEmptyString(versionRange)) {
      errors.push(
        `Required application "${universalIdentifier}" must have a non empty versionRange`,
      );
    }

    requiredApplicationUniversalIdentifiers.add(universalIdentifier);
  }

  if (config.defaultRoleUniversalIdentifier) {
    warnings.push(
      '`defaultRoleUniversalIdentifier` on defineApplication() is deprecated. Use defineApplicationRole() in your role file instead.',
    );
  }

  const { category } = config;

  if (isNonEmptyString(category) && !isKnownApplicationCategory(category)) {
    warnings.push(
      `Application category "${category}" is not a known ApplicationCategory (${APPLICATION_CATEGORIES.join(
        ', ',
      )}). Arbitrary category strings are kept for backward compatibility and may be removed. Ask for a new category at https://github.com/twentyhq/twenty.`,
    );
  }

  const assetNormalization = normalizeApplicationAssets(config);

  warnings.push(...assetNormalization.warnings);

  return createValidationResult({
    config: {
      ...config,
      logo: assetNormalization.logo,
      galleryImages: assetNormalization.galleryImages,
    },
    errors,
    warnings,
  });
};
