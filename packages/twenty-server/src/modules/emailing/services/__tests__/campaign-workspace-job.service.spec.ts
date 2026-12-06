import { type DataSource, type Repository } from 'typeorm';

import { type ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { CampaignWorkspaceJobService } from 'src/modules/emailing/services/campaign-workspace-job.service';

const WORKSPACE_WITH_CAMPAIGN_ID = '20202020-0000-4000-8000-000000000001';
const WORKSPACE_WITHOUT_CAMPAIGN_ID = '20202020-0000-4000-8000-000000000002';
const WORKSPACE_FAILING_PROBE_ID = '20202020-0000-4000-8000-000000000003';

describe('CampaignWorkspaceJobService', () => {
  const query = jest.fn();
  const find = jest.fn();
  const bulkAdd = jest.fn();
  const captureExceptions = jest.fn();

  const service = new CampaignWorkspaceJobService(
    { query } as unknown as DataSource,
    { find } as unknown as Repository<WorkspaceEntity>,
    { bulkAdd } as unknown as MessageQueueService,
    { captureExceptions } as unknown as ExceptionHandlerService,
  );

  const probeError = new Error('relation does not exist');

  beforeEach(() => {
    jest.resetAllMocks();
    find.mockResolvedValue([
      { id: WORKSPACE_WITH_CAMPAIGN_ID },
      { id: WORKSPACE_WITHOUT_CAMPAIGN_ID },
      { id: WORKSPACE_FAILING_PROBE_ID },
    ]);
    query.mockImplementation(async (sql: string) => {
      if (sql.includes(getWorkspaceSchemaName(WORKSPACE_WITH_CAMPAIGN_ID))) {
        return [{ '?column?': 1 }];
      }

      if (sql.includes(getWorkspaceSchemaName(WORKSPACE_FAILING_PROBE_ID))) {
        throw probeError;
      }

      return [];
    });
    bulkAdd.mockResolvedValue(undefined);
  });

  it('queues the job only for workspaces whose probe finds a campaign', async () => {
    await service.enqueueJobForWorkspacesWithMatchingCampaign({
      jobName: 'some-campaign-job',
      probe: { condition: '"status" = $1', parameters: ['SENDING'] },
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        '"deletedAt" IS NULL AND ("status" = $1) LIMIT 1',
      ),
      ['SENDING'],
    );
    expect(bulkAdd).toHaveBeenCalledTimes(1);
    expect(bulkAdd).toHaveBeenCalledWith(
      'some-campaign-job',
      [
        {
          data: { workspaceId: WORKSPACE_WITH_CAMPAIGN_ID },
          workspaceId: WORKSPACE_WITH_CAMPAIGN_ID,
          isWorkspaceJob: true,
        },
      ],
      expect.anything(),
    );
  });

  it('reports a failing probe without skipping the other workspaces', async () => {
    await service.enqueueJobForWorkspacesWithMatchingCampaign({
      jobName: 'some-campaign-job',
      probe: { condition: '"status" = $1', parameters: ['SENDING'] },
    });

    expect(captureExceptions).toHaveBeenCalledWith([probeError], {
      workspace: { id: WORKSPACE_FAILING_PROBE_ID },
    });
    expect(bulkAdd).toHaveBeenCalledTimes(1);
  });

  it('queues nothing when no workspace has a matching campaign', async () => {
    query.mockResolvedValue([]);

    await service.enqueueJobForWorkspacesWithMatchingCampaign({
      jobName: 'some-campaign-job',
      probe: { condition: '"status" = $1', parameters: ['SENDING'] },
    });

    expect(bulkAdd).not.toHaveBeenCalled();
  });
});
