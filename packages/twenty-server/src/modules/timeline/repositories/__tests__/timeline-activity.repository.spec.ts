import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { type TimelineActivityTypeSnapshot } from 'twenty-shared/timeline';

import { TimelineActivityRepository } from 'src/modules/timeline/repositories/timeline-activity.repository';

type UpsertArgs = Parameters<
  TimelineActivityRepository['upsertTimelineActivities']
>[0];

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const WORKSPACE_MEMBER_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';
const TIMELINE_ACTIVITY_TYPE_ID = '20202020-cccc-4d02-bf25-6aeccf7ea419';

const TIMELINE_ACTIVITY_TYPE_SNAPSHOT: TimelineActivityTypeSnapshot = {
  id: TIMELINE_ACTIVITY_TYPE_ID,
  universalIdentifier: 'company-updated',
  name: 'companyUpdated',
  label: 'Company updated',
  action: null,
  icon: null,
  objectUniversalIdentifier: 'company',
  frontComponentUniversalIdentifier: null,
};

const buildPayload = ({
  recordId,
  diff,
}: {
  recordId: string;
  diff: Record<string, { before: unknown; after: unknown }>;
}): UpsertArgs['payloads'][number] => ({
  recordId,
  happensAt: new Date('2026-01-01T00:00:00Z'),
  workspaceMemberId: WORKSPACE_MEMBER_ID,
  timelineActivityTypeId: TIMELINE_ACTIVITY_TYPE_ID,
  timelineActivityTypeSnapshot: TIMELINE_ACTIVITY_TYPE_SNAPSHOT,
  properties: { diff },
});

const buildRecentTimelineActivity = ({
  id,
  recordId,
  diff,
  timelineActivityTypeSnapshot,
}: {
  id: string;
  recordId: string;
  diff: Record<string, { before: unknown; after: unknown }>;
  timelineActivityTypeSnapshot: TimelineActivityTypeSnapshot | null;
}) => ({
  id,
  targetCompanyId: recordId,
  workspaceMemberId: WORKSPACE_MEMBER_ID,
  timelineActivityTypeId: TIMELINE_ACTIVITY_TYPE_ID,
  timelineActivityTypeSnapshot,
  linkedRecordId: null,
  properties: { diff },
});

const buildRepository = (recentTimelineActivities: unknown[]) => {
  const timelineActivityRepository = {
    find: jest.fn().mockResolvedValue(recentTimelineActivities),
    insert: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  };

  const workspaceOrmManager = {
    executeTransactionInWorkspaceContext: jest
      .fn()
      .mockImplementation(async (callback) =>
        callback({
          executeRawQuery: jest.fn(),
          getRepositoryWithoutPermissionChecks: jest
            .fn()
            .mockReturnValue(timelineActivityRepository),
        }),
      ),
  };

  return {
    repository: new TimelineActivityRepository(workspaceOrmManager as never),
    timelineActivityRepository,
  };
};

describe('TimelineActivityRepository', () => {
  describe('upsertTimelineActivities', () => {
    it('should merge every recent activity in one batched update with per row values', async () => {
      const { repository, timelineActivityRepository } = buildRepository([
        buildRecentTimelineActivity({
          id: 'activity-1',
          recordId: 'company-1',
          diff: { name: { before: 'Acme', after: 'Acme Inc' } },
          timelineActivityTypeSnapshot: TIMELINE_ACTIVITY_TYPE_SNAPSHOT,
        }),
        buildRecentTimelineActivity({
          id: 'activity-2',
          recordId: 'company-2',
          diff: { employees: { before: 1, after: 2 } },
          timelineActivityTypeSnapshot: null,
        }),
      ]);

      await repository.upsertTimelineActivities({
        workspaceId: WORKSPACE_ID,
        objectSingularName: 'company',
        payloads: [
          buildPayload({
            recordId: 'company-1',
            diff: { name: { before: 'Acme Inc', after: 'Acme Corp' } },
          }),
          buildPayload({
            recordId: 'company-2',
            diff: { city: { before: 'Paris', after: 'Lyon' } },
          }),
        ],
      });

      expect(timelineActivityRepository.update).not.toHaveBeenCalled();
      expect(timelineActivityRepository.insert).not.toHaveBeenCalled();
      expect(timelineActivityRepository.updateMany).toHaveBeenCalledTimes(1);
      expect(timelineActivityRepository.updateMany).toHaveBeenCalledWith([
        {
          criteria: 'activity-1',
          partialEntity: {
            properties: {
              diff: { name: { before: 'Acme', after: 'Acme Corp' } },
            },
            workspaceMemberId: WORKSPACE_MEMBER_ID,
          },
        },
        {
          criteria: 'activity-2',
          partialEntity: {
            properties: {
              diff: {
                employees: { before: 1, after: 2 },
                city: { before: 'Paris', after: 'Lyon' },
              },
            },
            workspaceMemberId: WORKSPACE_MEMBER_ID,
            timelineActivityTypeSnapshot: TIMELINE_ACTIVITY_TYPE_SNAPSHOT,
          },
        },
      ]);
    });

    it('should split merges larger than the batch update limit', async () => {
      const recordIds = Array.from(
        { length: QUERY_MAX_RECORDS + 1 },
        (_, index) => `company-${index}`,
      );
      const diff = { name: { before: 'A', after: 'B' } };

      const { repository, timelineActivityRepository } = buildRepository(
        recordIds.map((recordId) =>
          buildRecentTimelineActivity({
            id: `activity-${recordId}`,
            recordId,
            diff,
            timelineActivityTypeSnapshot: TIMELINE_ACTIVITY_TYPE_SNAPSHOT,
          }),
        ),
      );

      await repository.upsertTimelineActivities({
        workspaceId: WORKSPACE_ID,
        objectSingularName: 'company',
        payloads: recordIds.map((recordId) => buildPayload({ recordId, diff })),
      });

      const batchSizes = timelineActivityRepository.updateMany.mock.calls.map(
        ([inputs]) => inputs.length,
      );

      expect(batchSizes).toEqual([QUERY_MAX_RECORDS, 1]);
    });
  });
});
