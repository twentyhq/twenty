import { ApiKeyEntity } from 'src/engine/core-modules/api-key/api-key.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { UserApplicationVariableValueEntity } from 'src/engine/core-modules/application/application-variable/user-application-variable-value.entity';
import { BillingEntitlementEntity } from 'src/engine/core-modules/billing/entities/billing-entitlement.entity';
import { FeatureFlagEntity } from 'src/engine/core-modules/feature-flag/feature-flag.entity';
import { MetadataShareEntity } from 'src/engine/core-modules/metadata-share/metadata-share.entity';
import { UsageLimitEntity } from 'src/engine/core-modules/usage-limit/usage-limit.entity';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import { IndexFieldMetadataEntity } from 'src/engine/metadata-modules/index-metadata/index-field-metadata.entity';

export const ALL_WORKSPACE_CACHE_ENTITY_BY_NAME = {
  ...ALL_METADATA_ENTITY_BY_METADATA_NAME,
  application: ApplicationEntity,
  userApplicationVariableValue: UserApplicationVariableValueEntity,
  indexFieldMetadata: IndexFieldMetadataEntity,
  apiKey: ApiKeyEntity,
  featureFlag: FeatureFlagEntity,
  billingEntitlement: BillingEntitlementEntity,
  usageLimit: UsageLimitEntity,
  userWorkspace: UserWorkspaceEntity,
  metadataShare: MetadataShareEntity,
} as const;
