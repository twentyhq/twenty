import { INBOX_VIEW_PRESET_PARTICIPANT_FIELD_NAMES } from '@/ai/constants/inbox-view-preset-participant-field-names.const';
import { INBOX_VIEW_PRESET_THREAD_FIELD_NAMES } from '@/ai/constants/inbox-view-preset-thread-field-names.const';
import { AgentChatThreadConversationType } from '@/ai/types/AgentChatThreadConversationType';
import { turnViewPresetFilterIntoRecordGqlOperationFilter } from '@/ai/utils/turn-view-preset-filter-into-record-gql-operation-filter.util';
import { ViewPresetFilter } from '@/types/ViewPresetFilter';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';

const WORKSPACE_MEMBER_ID = '20202020-463f-435b-828c-107e007a2711';

const PERSONAL_PRESET_FILTERS = [
  ViewPresetFilter.INBOX_OPEN,
  ViewPresetFilter.INBOX_SNOOZED,
  ViewPresetFilter.INBOX_DONE,
  ViewPresetFilter.INBOX_MENTIONS,
];

const CHANNEL_PRESET_FILTERS = [
  ViewPresetFilter.INBOX_CHANNEL_OPEN,
  ViewPresetFilter.INBOX_CHANNEL_SNOOZED,
  ViewPresetFilter.INBOX_CHANNEL_DONE,
];

const ARCHIVED_WITHOUT_ACTIVITY_SINCE = [
  { channelArchivedAt: { is: 'NOT_NULL' }, lastActivityAt: { is: 'NULL' } },
  { channelArchivedAt: { gteField: 'lastActivityAt' } },
];

const LOGICAL_OPERATOR_KEYS = ['and', 'or', 'not'];

const collectFilteredFieldPaths = ({
  filter,
  parentPath = '',
}: {
  filter: unknown;
  parentPath?: string;
}): string[] => {
  if (Array.isArray(filter)) {
    return filter.flatMap((nestedFilter) =>
      collectFilteredFieldPaths({ filter: nestedFilter, parentPath }),
    );
  }

  if (!isPlainObject(filter)) {
    return [];
  }

  return Object.entries(filter).flatMap(([key, value]) => {
    if (LOGICAL_OPERATOR_KEYS.includes(key)) {
      return collectFilteredFieldPaths({ filter: value, parentPath });
    }

    if (key === 'participants') {
      return collectFilteredFieldPaths({
        filter: value,
        parentPath: 'participants.',
      });
    }

    return [`${parentPath}${key}`];
  });
};

describe('turnViewPresetFilterIntoRecordGqlOperationFilter', () => {
  it('filters on the member participant row and on the fields watched for live refresh, nothing else', () => {
    const filteredFieldPaths = Object.values(ViewPresetFilter).flatMap(
      (presetFilter) =>
        collectFilteredFieldPaths({
          filter: turnViewPresetFilterIntoRecordGqlOperationFilter({
            presetFilter,
            currentWorkspaceMemberId: WORKSPACE_MEMBER_ID,
          }),
        }),
    );

    expect(new Set(filteredFieldPaths)).toEqual(
      new Set([
        ...INBOX_VIEW_PRESET_THREAD_FIELD_NAMES,
        ...INBOX_VIEW_PRESET_PARTICIPANT_FIELD_NAMES.map(
          (fieldName) => `participants.${fieldName}`,
        ),
        'participants.workspaceMemberId',
      ]),
    );
  });

  it.each([null, undefined])(
    'adds no condition for a view whose preset is %s',
    (presetFilter) => {
      expect(
        turnViewPresetFilterIntoRecordGqlOperationFilter({
          presetFilter,
          currentWorkspaceMemberId: WORKSPACE_MEMBER_ID,
        }),
      ).toEqual({});
    },
  );

  it.each(PERSONAL_PRESET_FILTERS)(
    'leaves direct messages out of %s',
    (presetFilter) => {
      expect(
        turnViewPresetFilterIntoRecordGqlOperationFilter({
          presetFilter,
          currentWorkspaceMemberId: WORKSPACE_MEMBER_ID,
        }),
      ).toMatchObject({
        conversationType: {
          neq: AgentChatThreadConversationType.DIRECT_MESSAGE,
        },
      });
    },
  );

  it.each(PERSONAL_PRESET_FILTERS)(
    'matches no record for %s without a workspace member',
    (presetFilter) => {
      expect(
        turnViewPresetFilterIntoRecordGqlOperationFilter({
          presetFilter,
          currentWorkspaceMemberId: undefined,
        }),
      ).toEqual({ id: { is: 'NULL' } });
    },
  );

  it.each(CHANNEL_PRESET_FILTERS)(
    'reads %s from the thread alone',
    (presetFilter) => {
      const filter = turnViewPresetFilterIntoRecordGqlOperationFilter({
        presetFilter,
        currentWorkspaceMemberId: undefined,
      });

      expect(JSON.stringify(filter)).not.toContain('participants');
      expect(filter).not.toHaveProperty('conversationType');
    },
  );

  it('keeps a channel chat open until it is archived, and again once it has newer activity', () => {
    expect(
      turnViewPresetFilterIntoRecordGqlOperationFilter({
        presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
        currentWorkspaceMemberId: WORKSPACE_MEMBER_ID,
      }),
    ).toEqual({
      or: [
        { channelArchivedAt: { is: 'NULL' } },
        { channelArchivedAt: { ltField: 'lastActivityAt' } },
      ],
    });
  });

  it.each([
    [ViewPresetFilter.INBOX_CHANNEL_SNOOZED, 'NOT_NULL'],
    [ViewPresetFilter.INBOX_CHANNEL_DONE, 'NULL'],
  ] as const)(
    'lists %s chats archived without activity since, including chats with no activity',
    (presetFilter, channelSnoozedUntil) => {
      expect(
        turnViewPresetFilterIntoRecordGqlOperationFilter({
          presetFilter,
          currentWorkspaceMemberId: WORKSPACE_MEMBER_ID,
        }),
      ).toEqual({
        channelSnoozedUntil: { is: channelSnoozedUntil },
        or: ARCHIVED_WITHOUT_ACTIVITY_SINCE,
      });
    },
  );
});
