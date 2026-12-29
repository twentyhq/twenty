import { FieldActorSource } from 'twenty-shared/types';

import type { ObjectRecordEvent } from 'twenty-shared/database-events';

import { MAX_EVENTS_PER_TRIGGER_JOB } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/database-event/constants/max-events-per-trigger-job.constant';
import { buildLogicFunctionRecordEventJobData } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/database-event/utils/build-logic-function-record-event-job-data.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import type { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

const createMockEvent = (
  overrides: Partial<ObjectRecordEvent> = {},
): ObjectRecordEvent =>
  ({
    recordId: 'record-1',
    properties: {
      after: {},
    },
    ...overrides,
  }) as ObjectRecordEvent;

const createMockEvents = (
  count: number,
  overrides: Partial<ObjectRecordEvent> = {},
) =>
  Array.from({ length: count }, (_, index) =>
    createMockEvent({ recordId: `record-${index + 1}`, ...overrides }),
  );

const createMockWorkspaceEventBatch = (
  overrides: Partial<WorkspaceEventBatch<ObjectRecordEvent>> = {},
): WorkspaceEventBatch<ObjectRecordEvent> => ({
  name: 'company.updated',
  workspaceId: 'workspace-1',
  objectMetadata: getFlatObjectMetadataMock({
    universalIdentifier: 'company-uuid',
    nameSingular: 'company',
  }),
  events: [],
  ...overrides,
});

const buildJobData = ({
  events = [createMockEvent()],
  batchMode,
  workspaceEventBatch = createMockWorkspaceEventBatch(),
}: {
  events?: ObjectRecordEvent[];
  batchMode?: boolean;
  workspaceEventBatch?: WorkspaceEventBatch<ObjectRecordEvent>;
} = {}) =>
  buildLogicFunctionRecordEventJobData({
    workspaceEventBatch,
    logicFunctionId: 'function-1',
    batchMode,
    events,
  });

const getRecordId = (payload: unknown) =>
  (payload as ObjectRecordEvent).recordId;

const getBatchedRecordIds = (payload: unknown) =>
  (payload as { events: ObjectRecordEvent[] }).events.map(
    (event) => event.recordId,
  );

describe('buildLogicFunctionRecordEventJobData', () => {
  describe('triggering person', () => {
    it('should name the person whose mutation raised the event', () => {
      const [jobData] = buildJobData({
        events: [
          createMockEvent({
            userId: 'user-1',
            userWorkspaceId: 'user-workspace-1',
          }),
        ],
      });

      expect(jobData).toMatchObject({
        userId: 'user-1',
        userWorkspaceId: 'user-workspace-1',
      });
    });

    it('should name nobody for a mutation with no user behind it', () => {
      const [jobData] = buildJobData();

      expect(jobData).not.toHaveProperty('userId');
      expect(jobData).not.toHaveProperty('userWorkspaceId');
    });
  });

  describe('event actor', () => {
    const WORKFLOW_ACTOR = {
      source: FieldActorSource.WORKFLOW,
      name: 'Enrich new companies',
      workspaceMemberId: null,
      context: { workflowId: 'workflow-1' },
    };

    it('should keep the actor out of a single-event payload', () => {
      const [jobData] = buildJobData({
        events: [createMockEvent({ actor: WORKFLOW_ACTOR })],
      });

      expect(jobData.payload).not.toHaveProperty('actor');
    });

    it('should keep the actor out of batched events', () => {
      const [jobData] = buildJobData({
        events: [createMockEvent({ actor: WORKFLOW_ACTOR })],
        batchMode: true,
      });

      expect(jobData.payload).toMatchObject({
        events: [expect.not.objectContaining({ actor: expect.anything() })],
      });
    });
  });

  describe('one job per event', () => {
    it('should describe the event and the batch it came from', () => {
      const workspaceEventBatch = createMockWorkspaceEventBatch();

      expect(buildJobData({ workspaceEventBatch })).toEqual([
        {
          logicFunctionId: 'function-1',
          workspaceId: 'workspace-1',
          payload: {
            name: 'company.updated',
            workspaceId: 'workspace-1',
            objectMetadata: workspaceEventBatch.objectMetadata,
            recordId: 'record-1',
            properties: { after: {} },
          },
        },
      ]);
    });

    it.each([undefined, false])(
      'should keep one job per event, in order, when batchMode is %s',
      (batchMode) => {
        const result = buildJobData({ events: createMockEvents(3), batchMode });

        expect(result.map(({ payload }) => getRecordId(payload))).toEqual([
          'record-1',
          'record-2',
          'record-3',
        ]);
        result.forEach((jobData) => {
          expect(jobData.payload).not.toHaveProperty('events');
        });
      },
    );

    it('should build jobs from the given events, not from the events of the batch', () => {
      const result = buildJobData({
        workspaceEventBatch: createMockWorkspaceEventBatch({
          events: createMockEvents(3),
        }),
        events: [createMockEvent({ recordId: 'record-2' })],
      });

      expect(result.map(({ payload }) => getRecordId(payload))).toEqual([
        'record-2',
      ]);
    });
  });

  describe('batchMode', () => {
    it('should emit a single job when every event fits one chunk', () => {
      const result = buildJobData({
        events: createMockEvents(6),
        batchMode: true,
      });

      expect(result).toHaveLength(1);
      expect(getBatchedRecordIds(result[0].payload)).toEqual([
        'record-1',
        'record-2',
        'record-3',
        'record-4',
        'record-5',
        'record-6',
      ]);
      expect(result[0]).toMatchObject({
        logicFunctionId: 'function-1',
        workspaceId: 'workspace-1',
        payload: { name: 'company.updated', workspaceId: 'workspace-1' },
      });
    });

    it('should split into chunks of at most the ceiling, with a smaller remainder', () => {
      const result = buildJobData({
        events: createMockEvents(MAX_EVENTS_PER_TRIGGER_JOB * 2 + 1),
        batchMode: true,
      });

      expect(
        result.map(({ payload }) => getBatchedRecordIds(payload).length),
      ).toEqual([MAX_EVENTS_PER_TRIGGER_JOB, MAX_EVENTS_PER_TRIGGER_JOB, 1]);
    });

    it('should preserve event order across chunks', () => {
      const result = buildJobData({
        events: createMockEvents(MAX_EVENTS_PER_TRIGGER_JOB + 2),
        batchMode: true,
      });

      expect(
        result.flatMap(({ payload }) => getBatchedRecordIds(payload)),
      ).toEqual(
        Array.from(
          { length: MAX_EVENTS_PER_TRIGGER_JOB + 2 },
          (_, index) => `record-${index + 1}`,
        ),
      );
    });

    it('should never mix events triggered by different users in the same job', () => {
      const result = buildJobData({
        events: [
          createMockEvent({
            recordId: 'record-1',
            userId: 'user-1',
            userWorkspaceId: 'user-workspace-1',
          }),
          createMockEvent({
            recordId: 'record-2',
            userId: 'user-2',
            userWorkspaceId: 'user-workspace-2',
          }),
          createMockEvent({
            recordId: 'record-3',
            userId: 'user-1',
            userWorkspaceId: 'user-workspace-1',
          }),
          createMockEvent({ recordId: 'record-4' }),
        ],
        batchMode: true,
      });

      expect(result).toHaveLength(3);
      expect(result[0]).toMatchObject({
        userId: 'user-1',
        userWorkspaceId: 'user-workspace-1',
      });
      expect(getBatchedRecordIds(result[0].payload)).toEqual([
        'record-1',
        'record-3',
      ]);

      expect(result[1]).toMatchObject({
        userId: 'user-2',
        userWorkspaceId: 'user-workspace-2',
      });
      expect(getBatchedRecordIds(result[1].payload)).toEqual(['record-2']);

      expect(result[2]).not.toHaveProperty('userId');
      expect(result[2]).not.toHaveProperty('userWorkspaceId');
      expect(getBatchedRecordIds(result[2].payload)).toEqual(['record-4']);
    });

    it('should batch operations other than updated', () => {
      const result = buildJobData({
        workspaceEventBatch: createMockWorkspaceEventBatch({
          name: 'company.created',
        }),
        events: createMockEvents(3),
        batchMode: true,
      });

      expect(result).toHaveLength(1);
      expect(result[0].payload).toMatchObject({ name: 'company.created' });
      expect(getBatchedRecordIds(result[0].payload)).toHaveLength(3);
    });
  });

  describe('edge cases', () => {
    it.each([undefined, true])(
      'should build no job without events when batchMode is %s',
      (batchMode) => {
        expect(buildJobData({ events: [], batchMode })).toEqual([]);
      },
    );
  });
});
