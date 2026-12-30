import { isNonEmptyString } from '@sniptt/guards';
import { type Editor } from '@tiptap/react';
import { useId, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown, useDropdownPage } from 'twenty-ui/components/navigation';
import { IconPlus } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { useIsMobile } from 'twenty-ui/utilities';

import { type AiChatAddMenuReferenceItem } from '@/ai-chat/composer/types/AiChatAddMenuReferenceItem';
import { SuggestionItemPreviewTooltip } from '@/ui/suggestion/components/SuggestionItemPreviewTooltip';
import { SuggestionPreviewCard } from '@/ui/suggestion/components/SuggestionPreviewCard';
import { SUGGESTION_PREVIEW_WIDTH } from '@/ui/suggestion/constants/SuggestionPreviewWidth';

type AiChatAddMenuReferencesPageProps = {
  editor: Editor | null;
  title: string;
  searchLabel: string;
  loadingLabel: string;
  emptyLabel: string;
  createLabel: string;
  search: string;
  onSearchChange: (search: string) => void;
  items: AiChatAddMenuReferenceItem[];
  loading: boolean;
  onCreate?: () => void;
};

export const AiChatAddMenuReferencesPage = ({
  editor,
  title,
  searchLabel,
  loadingLabel,
  emptyLabel,
  createLabel,
  search,
  onSearchChange,
  items,
  loading,
  onCreate,
}: AiChatAddMenuReferencesPageProps) => {
  const { isActive } = useDropdownPage();
  const { getIcon } = useIcons();
  const isMobile = useIsMobile();
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const itemRowIdPrefix = useId();
  const getItemRowId = (itemId: string) => `${itemRowIdPrefix}-${itemId}`;

  const searchTargetItemId =
    isNonEmptyString(search.trim()) && !loading ? items[0]?.id : undefined;

  const previewedItem = [hoveredItemId, focusedItemId, searchTargetItemId]
    .map((itemId) => items.find((item) => item.id === itemId))
    .find(isDefined);

  const handleItemSelect = (item: AiChatAddMenuReferenceItem) => {
    if (!isDefined(editor)) {
      return;
    }

    editor.commands.insertContent(item.tagContent);
    editor.view.focus();
  };

  return (
    <>
      <Dropdown.Back>{title}</Dropdown.Back>
      <Dropdown.Search
        aria-label={searchLabel}
        placeholder={searchLabel}
        value={search}
        onValueChange={onSearchChange}
      />
      <Dropdown.Separator />
      <Dropdown.Section
        scrollable
        onPointerLeave={() => setHoveredItemId(null)}
      >
        {items.map((item) => {
          const ItemIcon = getIcon(item.icon);

          return (
            <Dropdown.OptionItem
              key={item.id}
              id={getItemRowId(item.id)}
              selected={false}
              indicator="none"
              disabled={loading}
              startIcon={<ItemIcon />}
              onPointerEnter={() => setHoveredItemId(item.id)}
              onFocus={() => setFocusedItemId(item.id)}
              onBlur={() => setFocusedItemId(null)}
              onSelect={() => handleItemSelect(item)}
            >
              {item.label}
            </Dropdown.OptionItem>
          );
        })}
        {items.length === 0 &&
          (loading ? (
            <Dropdown.Loading>{loadingLabel}</Dropdown.Loading>
          ) : (
            <Dropdown.Empty>{emptyLabel}</Dropdown.Empty>
          ))}
      </Dropdown.Section>
      {isDefined(onCreate) && (
        <>
          <Dropdown.Separator />
          <Dropdown.Section>
            <Dropdown.ActionItem startIcon={<IconPlus />} onClick={onCreate}>
              {createLabel}
            </Dropdown.ActionItem>
          </Dropdown.Section>
        </>
      )}
      {isActive && !isMobile && isDefined(previewedItem) && (
        <SuggestionItemPreviewTooltip
          key={previewedItem.id}
          anchor={() => document.getElementById(getItemRowId(previewedItem.id))}
          width={SUGGESTION_PREVIEW_WIDTH}
        >
          <SuggestionPreviewCard
            icon={previewedItem.icon}
            label={previewedItem.label}
            name={previewedItem.name}
            description={previewedItem.description}
          />
        </SuggestionItemPreviewTooltip>
      )}
    </>
  );
};
