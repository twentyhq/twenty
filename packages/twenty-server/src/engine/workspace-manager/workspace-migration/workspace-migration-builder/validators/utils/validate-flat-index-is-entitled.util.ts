import { msg, t } from '@lingui/core/macro';

import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { type BillingEntitlements } from 'src/engine/core-modules/billing/types/billing-entitlements.type';
import { IndexMetadataExceptionCode } from 'src/engine/metadata-modules/index-metadata/index-field-metadata.exception';
import { type UniversalFlatIndexMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-index-metadata.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationBuilderOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

type ValidateFlatIndexIsEntitledArgs = {
  flatIndex: Pick<
    UniversalFlatIndexMetadata,
    'name' | 'isUnique' | 'isSystemSideEffect'
  >;
  billingEntitlements: BillingEntitlements;
  buildOptions: Pick<WorkspaceMigrationBuilderOptions, 'isSystemBuild'>;
};

export const validateFlatIndexIsEntitled = ({
  flatIndex,
  billingEntitlements,
  buildOptions,
}: ValidateFlatIndexIsEntitledArgs): FlatEntityValidationError | undefined => {
  if (
    buildOptions.isSystemBuild ||
    flatIndex.isSystemSideEffect ||
    // TODO: isUnique should be gated too, to be decided. Public apps such as Slack
    // declare unique indexes, so gating them would block their install.
    flatIndex.isUnique ||
    billingEntitlements[BillingEntitlementKey.CUSTOM_INDEXES]
  ) {
    return undefined;
  }

  const indexName = flatIndex.name;

  return {
    code: IndexMetadataExceptionCode.CUSTOM_INDEXES_NOT_ENTITLED,
    message: t`Index "${indexName}" cannot be created: custom indexes are not included in the workspace plan`,
    userFriendlyMessage: msg`Your plan does not include creating indexes.`,
  };
};
