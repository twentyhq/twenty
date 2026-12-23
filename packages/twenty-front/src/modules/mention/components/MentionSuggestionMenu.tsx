import { forwardRef } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isInboxAssistantReference } from 'twenty-shared/ai';
import { SuggestionListItem } from '@/ui/suggestion/components/SuggestionListItem';

import type { MentionSearchResult } from '@/mention/types/MentionSearchResult';
import type { MentionSuggestionMenuProps } from '@/mention/types/MentionSuggestionMenuProps';
import { groupMentionSearchResultsBySection } from '@/mention/utils/groupMentionSearchResultsBySection';
import { isTeammateMentionSearchResult } from '@/mention/utils/isTeammateMentionSearchResult';
import { SuggestionMenu } from '@/ui/suggestion/components/SuggestionMenu';
import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';

const getItemKey = (item: MentionSearchResult) =>
  `${item.objectNameSingular}-${item.recordId}`;

const getItemSection = (item: MentionSearchResult) => ({
  key: isTeammateMentionSearchResult(item)
    ? StandardObjectNameSingular.WorkspaceMember
    : item.objectNameSingular,
  label: item.objectLabelPlural,
});

const renderItem = ({
  item,
  isSelected,
  onSelect,
  id,
}: {
  item: MentionSearchResult;
  isSelected: boolean;
  onSelect: (item: MentionSearchResult) => void;
  id: string;
}) => {
  const isAssistantReference = isInboxAssistantReference({
    kind: 'record',
    ...item,
  });

  return (
    <SuggestionListItem
      id={id}
      startIcon={
        isAssistantReference ? (
          <AiChatAssistantAvatar
            size={14}
            activity={isSelected ? 'idle' : 'static'}
          />
        ) : (
          <RecordAvatar
            recordChipData={{
              recordId: item.recordId,
              name: item.label,
              avatarShape: 'circle',
              avatarUrl: item.imageUrl,
              avatarGlyph: item.avatarGlyph,
            }}
            size="sm"
          />
        )
      }
      description={item.objectLabelSingular}
      selected={isSelected}
      onSelect={() => {
        onSelect(item);
      }}
    >
      {item.label}
    </SuggestionListItem>
  );
};

export const MentionSuggestionMenu = forwardRef<
  unknown,
  MentionSuggestionMenuProps
>((props, ref) => {
  const { items, onSelect, editor, range } = props;

  return (
    <SuggestionMenu
      ref={ref}
      highlightOnHover
      items={groupMentionSearchResultsBySection(items)}
      onSelect={onSelect}
      editor={editor}
      range={range}
      getItemKey={getItemKey}
      getItemSection={getItemSection}
      renderItem={({ item, isSelected, id }) =>
        renderItem({ item, isSelected, onSelect, id })
      }
    />
  );
});
