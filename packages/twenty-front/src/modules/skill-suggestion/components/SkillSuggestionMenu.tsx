import { forwardRef } from 'react';

import { SkillSuggestionMenuItem } from '@/skill-suggestion/components/SkillSuggestionMenuItem';
import { DEFAULT_SKILL_ICON } from '@/skill-suggestion/constants/DefaultSkillIcon';
import type { SkillSuggestionItem } from '@/skill-suggestion/types/SkillSuggestionItem';
import type { SkillSuggestionMenuProps } from '@/skill-suggestion/types/SkillSuggestionMenuProps';
import { SuggestionMenu } from '@/ui/suggestion/components/SuggestionMenu';
import { SuggestionPreviewCard } from '@/ui/suggestion/components/SuggestionPreviewCard';
import { SUGGESTION_PREVIEW_WIDTH } from '@/ui/suggestion/constants/SuggestionPreviewWidth';

const getItemKey = (item: SkillSuggestionItem) => item.id;

export const SkillSuggestionMenu = forwardRef<
  unknown,
  SkillSuggestionMenuProps
>((props, ref) => {
  const { items, onSelect, editor, range } = props;

  return (
    <SuggestionMenu
      ref={ref}
      items={items}
      onSelect={onSelect}
      editor={editor}
      range={range}
      getItemKey={getItemKey}
      renderItem={({ item, isSelected, id }) => (
        <SkillSuggestionMenuItem
          id={id}
          item={item}
          isSelected={isSelected}
          onSelect={onSelect}
        />
      )}
      selectedItemPreview={{
        render: ({ icon, label, name, description }) => (
          <SuggestionPreviewCard
            icon={icon ?? DEFAULT_SKILL_ICON}
            label={label}
            name={`/${name}`}
            description={description}
          />
        ),
        width: SUGGESTION_PREVIEW_WIDTH,
      }}
    />
  );
});
