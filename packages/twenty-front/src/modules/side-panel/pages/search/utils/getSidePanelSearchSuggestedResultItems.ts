import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { COMMAND_MENU_INLINE_SEARCH_RECORDS_LIMIT } from '@/command-menu-item/constants/CommandMenuInlineSearchRecordsLimit';
import { type SearchResultItem } from '@/side-panel/pages/search/types/SearchResultItem';

export const getSidePanelSearchSuggestedResultItems = ({
  searchResultItems,
  searchInput,
  objectFilterNameSingular,
}: {
  searchResultItems: SearchResultItem[];
  searchInput: string;
  objectFilterNameSingular: string | null;
}) => {
  const shouldDisplaySuggestedResults =
    isNonEmptyString(searchInput) && !isDefined(objectFilterNameSingular);

  if (!shouldDisplaySuggestedResults) {
    return {
      suggestedSearchResultItems: [],
      otherSearchResultItems: searchResultItems,
    };
  }

  return {
    suggestedSearchResultItems: searchResultItems.slice(
      0,
      COMMAND_MENU_INLINE_SEARCH_RECORDS_LIMIT,
    ),
    otherSearchResultItems: searchResultItems.slice(
      COMMAND_MENU_INLINE_SEARCH_RECORDS_LIMIT,
    ),
  };
};
