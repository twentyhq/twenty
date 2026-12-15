import { type EntityManager } from 'typeorm';

import {
  OPPORTUNITY_STRIPE_PLATFORM_MIGRATION_ID,
  OPPORTUNITY_ANTHROPIC_AI_MODEL_ID,
  OPPORTUNITY_NOTION_WORKSPACE_ID,
  OPPORTUNITY_STRIPE_API_INTEGRATION_ID,
  OPPORTUNITY_AIRBNB_ENTERPRISE_ID,
  OPPORTUNITY_FIGMA_DESIGN_ID,
} from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-opportunities.util';

const PREFILLED_OPPORTUNITY_IDS = [
  OPPORTUNITY_STRIPE_PLATFORM_MIGRATION_ID,
  OPPORTUNITY_ANTHROPIC_AI_MODEL_ID,
  OPPORTUNITY_NOTION_WORKSPACE_ID,
  OPPORTUNITY_STRIPE_API_INTEGRATION_ID,
  OPPORTUNITY_AIRBNB_ENTERPRISE_ID,
  OPPORTUNITY_FIGMA_DESIGN_ID,
];

// prefill runs before the creator has a workspace member, so ownership is set once they do
export const assignPrefilledOpportunitiesToCreator = async ({
  entityManager,
  schemaName,
  userId,
}: {
  entityManager: EntityManager;
  schemaName: string;
  userId: string;
}) => {
  await entityManager.query(
    `UPDATE "${schemaName}"."opportunity"
     SET "ownerId" = (SELECT "id" FROM "${schemaName}"."workspaceMember" WHERE "userId" = $1 LIMIT 1)
     WHERE "id" = ANY($2) AND "ownerId" IS NULL`,
    [userId, PREFILLED_OPPORTUNITY_IDS],
  );
};
