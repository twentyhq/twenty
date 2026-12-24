import {
  getDeclaredLegacyRoleRecordsPermissionsKeys,
  inboxChannelPermissionSchema,
  toLegacyInboxChannelPermission,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { getDeprecatedRecordsPermissionsWarnings } from '@/sdk/define/roles/get-deprecated-records-permissions-warnings';
import { getShadowedRowLevelPermissionRuleWarnings } from '@/sdk/define/roles/get-shadowed-row-level-permission-rule-warnings';
import { type RoleConfig } from '@/sdk/define/roles/role-config';
import { validateRecordsPermissions } from '@/sdk/define/roles/validate-records-permissions';

const keepEachPermissionFlagOnce = <
  TConfig extends Pick<RoleConfig, 'permissionFlagUniversalIdentifiers'>,
>(
  config: TConfig,
): TConfig =>
  isDefined(config.permissionFlagUniversalIdentifiers)
    ? {
        ...config,
        permissionFlagUniversalIdentifiers: [
          ...new Set(config.permissionFlagUniversalIdentifiers),
        ],
      }
    : config;

export const defineRole: DefineEntity<RoleConfig> = (config) => {
  const errors = [];
  const channelAccess = inboxChannelPermissionSchema.safeParse(config);

  if (!channelAccess.success) {
    errors.push(...channelAccess.error.issues.map((issue) => issue.message));
  }

  if (!config.universalIdentifier) {
    errors.push('Role must have a universalIdentifier');
  }

  if (!config.label) {
    errors.push('Role must have a label');
  }

  if (config.objectPermissions) {
    for (const permission of config.objectPermissions) {
      if (!permission.objectUniversalIdentifier) {
        errors.push('Object permission must have an objectUniversalIdentifier');
      }
    }
  }

  const applicationUniversalIdentifiers = new Set<string>();

  for (const permission of config.applicationPermissions ?? []) {
    if (!permission.applicationUniversalIdentifier) {
      errors.push(
        'Application permission must have an applicationUniversalIdentifier',
      );
    } else if (
      applicationUniversalIdentifiers.has(
        permission.applicationUniversalIdentifier,
      )
    ) {
      errors.push(
        `Duplicate application permission for "${permission.applicationUniversalIdentifier}"`,
      );
    } else {
      applicationUniversalIdentifiers.add(
        permission.applicationUniversalIdentifier,
      );
    }
  }

  if (config.fieldPermissions) {
    for (const permission of config.fieldPermissions) {
      if (!permission.objectUniversalIdentifier) {
        errors.push('Field permission must have an objectUniversalIdentifier');
      }

      if (!permission.fieldUniversalIdentifier) {
        errors.push('Field permission must have a fieldUniversalIdentifier');
      }
    }
  }

  const predicateGroupUniversalIdentifiers = new Set<string>();

  if (config.rowLevelPermissionPredicateGroups) {
    for (const group of config.rowLevelPermissionPredicateGroups) {
      if (!group.universalIdentifier) {
        errors.push(
          'Row level permission predicate group must have a universalIdentifier',
        );
      } else if (
        predicateGroupUniversalIdentifiers.has(group.universalIdentifier)
      ) {
        errors.push(
          `Duplicate row level permission predicate group universalIdentifier "${group.universalIdentifier}"`,
        );
      } else {
        predicateGroupUniversalIdentifiers.add(group.universalIdentifier);
      }

      if (!group.objectUniversalIdentifier) {
        errors.push(
          'Row level permission predicate group must have an objectUniversalIdentifier',
        );
      }

      if (!group.logicalOperator) {
        errors.push(
          'Row level permission predicate group must have a logicalOperator',
        );
      }
    }
  }

  const predicateUniversalIdentifiers = new Set<string>();

  if (config.rowLevelPermissionPredicates) {
    for (const predicate of config.rowLevelPermissionPredicates) {
      if (!predicate.universalIdentifier) {
        errors.push(
          'Row level permission predicate must have a universalIdentifier',
        );
      } else if (
        predicateUniversalIdentifiers.has(predicate.universalIdentifier)
      ) {
        errors.push(
          `Duplicate row level permission predicate universalIdentifier "${predicate.universalIdentifier}"`,
        );
      } else {
        predicateUniversalIdentifiers.add(predicate.universalIdentifier);
      }

      if (!predicate.objectUniversalIdentifier) {
        errors.push(
          'Row level permission predicate must have an objectUniversalIdentifier',
        );
      }

      if (!predicate.fieldUniversalIdentifier) {
        errors.push(
          'Row level permission predicate must have a fieldUniversalIdentifier',
        );
      }

      if (!predicate.operand) {
        errors.push('Row level permission predicate must have an operand');
      }

      if (
        predicate.predicateGroupUniversalIdentifier &&
        !predicateGroupUniversalIdentifiers.has(
          predicate.predicateGroupUniversalIdentifier,
        )
      ) {
        errors.push(
          `Row level permission predicate references unknown predicate group "${predicate.predicateGroupUniversalIdentifier}"`,
        );
      }
    }
  }

  // Same rule as the server sync: predicates may still sit next to recordsPermissions, grants may not
  const conflictingDeprecatedKeys = isDefined(config.recordsPermissions)
    ? getDeclaredLegacyRoleRecordsPermissionsKeys({ role: config }).filter(
        (deprecatedKey) =>
          deprecatedKey !== 'rowLevelPermissionPredicates' &&
          deprecatedKey !== 'rowLevelPermissionPredicateGroups',
      )
    : [];

  if (conflictingDeprecatedKeys.length > 0) {
    errors.push(
      `Role declares recordsPermissions together with the deprecated properties ${conflictingDeprecatedKeys.join(', ')}. Move them into recordsPermissions.`,
    );
  }

  return createValidationResult({
    config: keepEachPermissionFlagOnce(
      channelAccess.success ? toLegacyInboxChannelPermission(config) : config,
    ),
    errors: [...errors, ...validateRecordsPermissions(config)],
    warnings: [
      ...(isDefined(config.canAccessAllAgentChatChannels)
        ? [
            'canAccessAllAgentChatChannels is deprecated. Use canAccessAllInboxChannels instead.',
          ]
        : []),
      ...getDeprecatedRecordsPermissionsWarnings({
        label: config.label,
        role: config,
      }),
      ...getShadowedRowLevelPermissionRuleWarnings(config),
    ],
  });
};
