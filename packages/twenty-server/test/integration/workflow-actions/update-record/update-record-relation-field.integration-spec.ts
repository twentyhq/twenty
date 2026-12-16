import { runWorkflowActionStep } from 'test/integration/graphql/suites/workflow/utils/run-workflow-action-step.util';
import { findRecordNodesByFilter } from 'test/integration/utils/find-records-by-filter.util';

import { OPPORTUNITY_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/opportunity-data-seeds.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const OPPORTUNITY_ID = OPPORTUNITY_DATA_SEED_IDS.ID_1;

const findOwnerId = async () => {
  const [opportunity] = await findRecordNodesByFilter<{
    ownerId: string | null;
  }>('opportunity', 'opportunities', 'ownerId', {
    id: { eq: OPPORTUNITY_ID },
  });

  return opportunity.ownerId;
};

describe('UPDATE_RECORD workflow action on a relation field (integration)', () => {
  let initialOwnerId: string | null;

  beforeAll(async () => {
    initialOwnerId = await findOwnerId();
  });

  afterAll(async () => {
    await runWorkflowActionStep({
      name: 'Restore the opportunity owner',
      stepType: 'UPDATE_RECORD',
      input: {
        objectName: 'opportunity',
        objectRecordId: OPPORTUNITY_ID,
        objectRecord: { ownerId: initialOwnerId },
        fieldsToUpdate: ['ownerId'],
      },
    });
  });

  it.each([
    {
      listedBy: 'its join column',
      ownerId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      objectRecord: { ownerId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY },
      fieldToUpdate: 'ownerId',
    },
    {
      listedBy: 'its name',
      ownerId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
      objectRecord: { owner: { id: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL } },
      fieldToUpdate: 'owner',
    },
  ])(
    'updates a many-to-one relation listed by $listedBy',
    async ({ ownerId, objectRecord, fieldToUpdate }) => {
      const workflowRun = await runWorkflowActionStep({
        name: 'Assign the opportunity owner',
        stepType: 'UPDATE_RECORD',
        input: {
          objectName: 'opportunity',
          objectRecordId: OPPORTUNITY_ID,
          objectRecord,
          fieldsToUpdate: [fieldToUpdate],
        },
      });

      expect(workflowRun).toMatchObject({
        status: 'COMPLETED',
        stepStatus: 'SUCCESS',
      });
      expect(await findOwnerId()).toBe(ownerId);
    },
  );
});
