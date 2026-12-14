import { Test } from '@nestjs/testing';

import { type ObjectRecordUpsertEvent } from 'twenty-shared/database-events';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { AutomatedTriggerType } from 'src/engine/core-modules/workflow/enums/automated-trigger-type.enum';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowDatabaseEventTriggerListener } from 'src/modules/workflow/workflow-trigger/automated-trigger/listeners/workflow-database-event-trigger.listener';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

const WORKSPACE_ID = 'workspace-id';
const CUSTOM_APPLICATION_ID = 'custom-application-id';
const MARKETPLACE_APPLICATION_ID = 'marketplace-application-id';

const buildApplication = (id: string) => ({
  id,
  universalIdentifier: `${id}-universal-identifier`,
  version: '1.0.0',
  deletedAt: null,
});

const buildTrigger = ({
  workflowId,
  applicationId,
}: {
  workflowId: string;
  applicationId: string;
}) => ({
  workflowId,
  coreWorkflowVersionId: `${workflowId}-version`,
  applicationId,
  type: AutomatedTriggerType.DATABASE_EVENT,
  settings: { eventName: 'company.upserted', outputSchema: {} },
});

const buildEvent = (recordId: string): ObjectRecordUpsertEvent => ({
  eventId: `${recordId}-event-id`,
  recordId,
  properties: { after: { id: recordId } },
});

describe('WorkflowDatabaseEventTriggerListener', () => {
  let enqueueTriggersOrFailRuns: jest.Mock;
  let listener: WorkflowDatabaseEventTriggerListener;

  beforeEach(async () => {
    enqueueTriggersOrFailRuns = jest.fn().mockResolvedValue(undefined);

    const module = await Test.createTestingModule({
      providers: [
        WorkflowDatabaseEventTriggerListener,
        { provide: WorkspaceOrmManager, useValue: {} },
        { provide: WorkflowMetadataReadService, useValue: {} },
        {
          provide: WorkflowTriggerDispatchWorkspaceService,
          useValue: { enqueueTriggersOrFailRuns },
        },
        {
          provide: WorkspaceCacheService,
          useValue: {
            getOrRecompute: jest.fn().mockResolvedValue({
              workflowAutomatedTriggerMaps: {
                byWorkflowId: {
                  'custom-workflow-id': buildTrigger({
                    workflowId: 'custom-workflow-id',
                    applicationId: CUSTOM_APPLICATION_ID,
                  }),
                  'marketplace-workflow-id': buildTrigger({
                    workflowId: 'marketplace-workflow-id',
                    applicationId: MARKETPLACE_APPLICATION_ID,
                  }),
                },
              },
              flatApplicationMaps: {
                byId: {
                  [CUSTOM_APPLICATION_ID]: buildApplication(
                    CUSTOM_APPLICATION_ID,
                  ),
                  [MARKETPLACE_APPLICATION_ID]: buildApplication(
                    MARKETPLACE_APPLICATION_ID,
                  ),
                },
              },
            }),
          },
        },
        {
          provide: RecordEventPermissionsReadService,
          useValue: {
            filterReadableEvents: jest.fn(
              async ({
                eventBatch,
              }: {
                eventBatch: WorkspaceEventBatch<ObjectRecordUpsertEvent>;
              }) => eventBatch.events,
            ),
          },
        },
        {
          provide: ApplicationService,
          useValue: {
            findWorkspaceTwentyStandardAndCustomApplicationOrThrow: jest
              .fn()
              .mockResolvedValue({
                twentyStandardFlatApplication: {
                  id: 'standard-application-id',
                },
                workspaceCustomFlatApplication: { id: CUSTOM_APPLICATION_ID },
              }),
          },
        },
        {
          provide: CoreEntityCacheService,
          useValue: { get: jest.fn().mockResolvedValue({ id: WORKSPACE_ID }) },
        },
      ],
    }).compile();

    listener = module.get(WorkflowDatabaseEventTriggerListener);
  });

  it('should enqueue every matching workflow and record in a single dispatch', async () => {
    await listener.handleObjectRecordUpsertEvent({
      name: 'company.upserted',
      workspaceId: WORKSPACE_ID,
      objectMetadata: getFlatObjectMetadataMock({
        universalIdentifier: 'company-universal-identifier',
        nameSingular: 'company',
      }),
      events: [buildEvent('record-1'), buildEvent('record-2')],
    });

    expect(enqueueTriggersOrFailRuns).toHaveBeenCalledTimes(1);

    const [{ jobs, jobSettings }] = enqueueTriggersOrFailRuns.mock.calls[0];

    expect(jobSettings).toEqual({ retryLimit: 3 });
    expect(jobs).toEqual(
      ['custom', 'marketplace'].flatMap((prefix) =>
        ['record-1', 'record-2'].map((recordId) => ({
          jobData: {
            workspaceId: WORKSPACE_ID,
            workflowId: `${prefix}-workflow-id`,
            coreWorkflowVersionId: `${prefix}-workflow-id-version`,
            payload: expect.objectContaining({ recordId }),
          },
          jobScope: {
            workspaceId: WORKSPACE_ID,
            applicationUniversalIdentifier: `${prefix}-application-id-universal-identifier`,
          },
        })),
      ),
    );
  });
});
