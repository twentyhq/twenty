import { type TimelineActivityTypeSnapshot } from 'twenty-shared/timeline';
import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';

import {
  buildTimelineActivityMergeKey,
  buildTimelineActivityMergeKeyCandidates,
} from 'src/modules/timeline/utils/build-timeline-activity-merge-key.util';

const buildSnapshot = (
  overrides: Partial<TimelineActivityTypeSnapshot> = {},
): TimelineActivityTypeSnapshot => ({
  id: '20202020-0000-4000-8000-000000000001',
  universalIdentifier: '20202020-0000-4000-8000-000000000002',
  name: 'recordUpdated',
  label: 'was updated by',
  action: 'updated',
  icon: 'IconPencil',
  objectUniversalIdentifier: null,
  frontComponentUniversalIdentifier: null,
  ...overrides,
});

const buildWorkflowActor = (workflowId: string): ActorMetadata => ({
  source: FieldActorSource.WORKFLOW,
  name: 'Enrich new companies',
  workspaceMemberId: null,
  context: { workflowId },
});

const buildKey = ({
  workspaceMemberId = '20202020-0000-4000-8000-000000000003',
  actor,
  snapshot = buildSnapshot(),
}: {
  workspaceMemberId?: string | null;
  actor?: ActorMetadata;
  snapshot?: TimelineActivityTypeSnapshot;
} = {}) =>
  buildTimelineActivityMergeKey({
    recordId: '20202020-0000-4000-8000-000000000004',
    workspaceMemberId,
    actor,
    timelineActivityTypeId: '20202020-0000-4000-8000-000000000001',
    timelineActivityTypeSnapshot: snapshot,
  });

describe('buildTimelineActivityMergeKey', () => {
  it('ignores live presentation values while preserving frozen semantics', () => {
    expect(
      buildKey({
        snapshot: buildSnapshot({
          name: 'renamed',
          label: 'has changed',
          icon: 'IconRefresh',
          frontComponentUniversalIdentifier:
            '20202020-0000-4000-8000-000000000005',
        }),
      }),
    ).toBe(buildKey());
  });

  it.each([
    { action: 'created' },
    {
      universalIdentifier: '20202020-0000-4000-8000-000000000006',
    },
    {
      objectUniversalIdentifier: '20202020-0000-4000-8000-000000000007',
    },
  ] satisfies Partial<TimelineActivityTypeSnapshot>[])(
    'keeps semantic snapshot fields in the frozen merge identity',
    (snapshotOverride) => {
      expect(buildKey({ snapshot: buildSnapshot(snapshotOverride) })).not.toBe(
        buildKey(),
      );
    },
  );

  it('normalizes an absent author', () => {
    expect(buildKey({ workspaceMemberId: null })).toBe(
      buildTimelineActivityMergeKey({
        recordId: '20202020-0000-4000-8000-000000000004',
        workspaceMemberId: undefined,
        timelineActivityTypeId: '20202020-0000-4000-8000-000000000001',
        timelineActivityTypeSnapshot: buildSnapshot(),
      }),
    );
  });

  it('keeps activities of different memberless actors apart', () => {
    expect(
      buildKey({
        workspaceMemberId: null,
        actor: buildWorkflowActor('20202020-0000-4000-8000-000000000008'),
      }),
    ).not.toBe(
      buildKey({
        workspaceMemberId: null,
        actor: buildWorkflowActor('20202020-0000-4000-8000-000000000009'),
      }),
    );
  });

  it('keeps activities of same-named API keys apart', () => {
    const buildApiKeyActor = (apiKeyId: string): ActorMetadata => ({
      source: FieldActorSource.API,
      name: 'Zapier',
      workspaceMemberId: null,
      context: { apiKeyId },
    });

    expect(
      buildKey({
        workspaceMemberId: null,
        actor: buildApiKeyActor('20202020-0000-4000-8000-000000000010'),
      }),
    ).not.toBe(
      buildKey({
        workspaceMemberId: null,
        actor: buildApiKeyActor('20202020-0000-4000-8000-000000000011'),
      }),
    );
  });

  it('merges a memberless default actor with activities stored without one', () => {
    expect(
      buildKey({
        workspaceMemberId: null,
        actor: {
          source: FieldActorSource.MANUAL,
          name: 'System',
          workspaceMemberId: null,
          context: {},
        },
      }),
    ).toBe(buildKey({ workspaceMemberId: null }));
  });

  it('ignores the actor when a workspace member is the author', () => {
    expect(
      buildKey({
        actor: buildWorkflowActor('20202020-0000-4000-8000-000000000008'),
      }),
    ).toBe(buildKey());
  });

  it('falls back to the pre-snapshot identity during rolling upgrades', () => {
    const args = {
      recordId: '20202020-0000-4000-8000-000000000004',
      workspaceMemberId: '20202020-0000-4000-8000-000000000003',
      timelineActivityTypeId: '20202020-0000-4000-8000-000000000001',
      timelineActivityTypeSnapshot: buildSnapshot(),
    };

    expect(buildTimelineActivityMergeKeyCandidates(args)).toEqual([
      buildTimelineActivityMergeKey(args),
      buildTimelineActivityMergeKey({
        ...args,
        timelineActivityTypeSnapshot: null,
      }),
    ]);
  });
});
