import { InboxThreadConversationType } from '@/ai/types/InboxThreadConversationType';
import { turnPersonalInboxViewPresetFilterIntoRecordGqlOperationFilter } from '@/ai/utils/turn-personal-inbox-view-preset-filter-into-record-gql-operation-filter.util';
import { type RecordGqlOperationFilter } from '@/types/RecordGqlOperationFilter';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';

const WORKSPACE_MEMBER_ID = '20202020-463f-435b-828c-107e007a2711';

const NOT_DIRECT_MESSAGE = {
  conversationType: { neq: InboxThreadConversationType.DIRECT_MESSAGE },
};

const PRESET_FILTERS = [
  'INBOX_OPEN',
  'INBOX_SNOOZED',
  'INBOX_DONE',
  'INBOX_MENTIONS',
] as const;

const OPEN_PARTICIPANT = {
  workspaceMemberId: { eq: WORKSPACE_MEMBER_ID },
  isSubscribed: { eq: true },
  or: [
    { archivedAt: { is: 'NULL' } },
    { archivedAt: { ltField: 'thread.lastActivityAt' } },
  ],
};

const collectParticipantFilters = (filter: unknown): unknown[] => {
  if (Array.isArray(filter)) {
    return filter.flatMap(collectParticipantFilters);
  }

  if (!isPlainObject(filter)) {
    return [];
  }

  return Object.entries(filter).flatMap(([key, value]) =>
    key === 'participants' ? [value] : collectParticipantFilters(value),
  );
};

const computeFilter = (
  presetFilter: Parameters<
    typeof turnPersonalInboxViewPresetFilterIntoRecordGqlOperationFilter
  >[0]['presetFilter'],
): RecordGqlOperationFilter =>
  turnPersonalInboxViewPresetFilterIntoRecordGqlOperationFilter({
    presetFilter,
    workspaceMemberId: WORKSPACE_MEMBER_ID,
  });

describe('turnPersonalInboxViewPresetFilterIntoRecordGqlOperationFilter', () => {
  it.each(PRESET_FILTERS)(
    'reads only the member own participant row for %s',
    (presetFilter) => {
      const participantFilters = collectParticipantFilters(
        computeFilter(presetFilter),
      );

      expect(participantFilters.length).toBeGreaterThan(0);

      for (const participantFilter of participantFilters) {
        expect(participantFilter).toMatchObject({
          workspaceMemberId: { eq: WORKSPACE_MEMBER_ID },
        });
      }
    },
  );

  it.each(PRESET_FILTERS)(
    'leaves direct messages out of %s',
    (presetFilter) => {
      expect(computeFilter(presetFilter)).toMatchObject(NOT_DIRECT_MESSAGE);
    },
  );

  it('keeps a filed chat open once it has newer activity', () => {
    expect(computeFilter('INBOX_OPEN')).toEqual({
      ...NOT_DIRECT_MESSAGE,
      participants: OPEN_PARTICIPANT,
    });
  });

  it('counts a mention until it is resolved', () => {
    expect(computeFilter('INBOX_MENTIONS')).toEqual({
      ...NOT_DIRECT_MESSAGE,
      participants: {
        ...OPEN_PARTICIPANT,
        lastMentionedAt: { is: 'NOT_NULL' },
        and: [
          {
            or: [
              { mentionsResolvedAt: { is: 'NULL' } },
              { mentionsResolvedAt: { ltField: 'lastMentionedAt' } },
            ],
          },
        ],
      },
    });
  });

  it('lists snoozed chats without activity since they were filed', () => {
    expect(computeFilter('INBOX_SNOOZED')).toEqual({
      ...NOT_DIRECT_MESSAGE,
      or: [
        {
          lastActivityAt: { is: 'NULL' },
          participants: {
            workspaceMemberId: { eq: WORKSPACE_MEMBER_ID },
            isSubscribed: { eq: true },
            archivedAt: { is: 'NOT_NULL' },
            snoozedUntil: { is: 'NOT_NULL' },
          },
        },
        {
          participants: {
            workspaceMemberId: { eq: WORKSPACE_MEMBER_ID },
            isSubscribed: { eq: true },
            snoozedUntil: { is: 'NOT_NULL' },
            archivedAt: { gteField: 'thread.lastActivityAt' },
          },
        },
      ],
    });
  });

  it('lists unsubscribed chats under done whatever their activity', () => {
    expect(computeFilter('INBOX_DONE')).toMatchObject({
      or: expect.arrayContaining([
        {
          participants: {
            workspaceMemberId: { eq: WORKSPACE_MEMBER_ID },
            isSubscribed: { eq: false },
            archivedAt: { is: 'NOT_NULL' },
          },
        },
      ]),
    });
  });
});
