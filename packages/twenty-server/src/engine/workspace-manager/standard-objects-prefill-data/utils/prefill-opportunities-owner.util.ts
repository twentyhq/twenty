import { type EntityManager } from 'typeorm';

import {
  OPPORTUNITY_AIRBNB_ENTERPRISE_ID,
  OPPORTUNITY_ANTHROPIC_AI_MODEL_ID,
  OPPORTUNITY_FIGMA_DESIGN_ID,
  OPPORTUNITY_NOTION_WORKSPACE_ID,
  OPPORTUNITY_STRIPE_API_INTEGRATION_ID,
  OPPORTUNITY_STRIPE_PLATFORM_MIGRATION_ID,
} from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-opportunities.util';

export const prefillOpportunitiesOwner = async (
  entityManager: EntityManager,
  schemaName: string,
) => {
  await entityManager.query(
    `UPDATE "${schemaName}"."opportunity" SET "ownerId" = (SELECT "id" FROM "${schemaName}"."workspaceMember" ORDER BY "createdAt" LIMIT 1) WHERE "id" = ANY($1) AND "ownerId" IS NULL`,
    [
      [
        OPPORTUNITY_STRIPE_PLATFORM_MIGRATION_ID,
        OPPORTUNITY_ANTHROPIC_AI_MODEL_ID,
        OPPORTUNITY_NOTION_WORKSPACE_ID,
        OPPORTUNITY_STRIPE_API_INTEGRATION_ID,
        OPPORTUNITY_AIRBNB_ENTERPRISE_ID,
        OPPORTUNITY_FIGMA_DESIGN_ID,
      ],
    ],
  );
};
