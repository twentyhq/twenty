import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { SidePanelSearchRecordItem } from '@/side-panel/pages/search/components/SidePanelSearchRecordItem';
import { type SearchResultItem } from '@/side-panel/pages/search/types/SearchResultItem';
import { useLingui } from '@lingui/react/macro';
import { type Ref } from 'react';
import { IconSearch } from 'twenty-ui/icon';

type SidePanelSearchRecordSuggestedSectionProps = {
  searchResultItems: SearchResultItem[];
  previewedItemId?: string;
  previewAnchorRef: Ref<HTMLDivElement>;
};

export const SidePanelSearchRecordSuggestedSection = ({
  searchResultItems,
  previewedItemId,
  previewAnchorRef,
}: SidePanelSearchRecordSuggestedSectionProps) => {
  const { t } = useLingui();

  return (
    <CommandMenuItemSectionGroup
      heading={t`Suggested results`}
      Icon={IconSearch}
    >
      {searchResultItems.map((item) => (
        <SidePanelSearchRecordItem
          key={item.id}
          item={item}
          anchorRef={previewedItemId === item.id ? previewAnchorRef : undefined}
        />
      ))}
    </CommandMenuItemSectionGroup>
  );
};
