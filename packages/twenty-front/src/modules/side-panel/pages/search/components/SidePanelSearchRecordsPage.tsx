import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { useReadableObjectMetadataItems } from '@/object-metadata/hooks/useReadableObjectMetadataItems';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { SidePanelSearchRecordObjectSection } from '@/side-panel/pages/search/components/SidePanelSearchRecordObjectSection';
import { SidePanelSearchRecordPreviewCard } from '@/side-panel/pages/search/components/SidePanelSearchRecordPreviewCard';
import { SidePanelSearchRecordSuggestedSection } from '@/side-panel/pages/search/components/SidePanelSearchRecordSuggestedSection';
import { SIDE_PANEL_SEARCH_RECORD_PREVIEW_WIDTH } from '@/side-panel/pages/search/constants/SidePanelSearchRecordPreviewWidth';
import { useSidePanelSearchRecordPreviewItem } from '@/side-panel/pages/search/hooks/useSidePanelSearchRecordPreviewItem';
import { useSidePanelSearchRecords } from '@/side-panel/pages/search/hooks/useSidePanelSearchRecords';
import { type SearchResultItemGroup } from '@/side-panel/pages/search/types/SearchResultItemGroup';
import { getSidePanelSearchSuggestedResultItems } from '@/side-panel/pages/search/utils/getSidePanelSearchSuggestedResultItems';
import { sidePanelSearchObjectFilterState } from '@/side-panel/states/sidePanelSearchObjectFilterState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsMobile } from 'twenty-ui/utilities';
import { css } from '@linaria/core';
import groupBy from 'lodash.groupby';
import { useMemo, useRef } from 'react';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

// The card brings its own surface, so the tooltip only contributes the shadow.
const previewTooltipClass = css`
  background: transparent;
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  padding: 0;
`;

export const SidePanelSearchRecordsPage = () => {
  const {
    searchResultItems,
    debouncedSearchInput,
    loading,
    isWaitingForDebouncedSearch,
    noResults,
    error,
  } = useSidePanelSearchRecords();
  const sidePanelSearchObjectFilter = useAtomStateValue(
    sidePanelSearchObjectFilterState,
  );
  const { readableObjectMetadataItems } = useReadableObjectMetadataItems();
  const isMobile = useIsMobile();

  const { suggestedSearchResultItems, otherSearchResultItems } = useMemo(
    () =>
      getSidePanelSearchSuggestedResultItems({
        searchResultItems,
        searchInput: debouncedSearchInput,
        objectFilterNameSingular: sidePanelSearchObjectFilter,
      }),
    [searchResultItems, debouncedSearchInput, sidePanelSearchObjectFilter],
  );

  const searchResultItemGroups: SearchResultItemGroup[] = useMemo(
    () =>
      Object.entries(
        groupBy(otherSearchResultItems, (item) => item.objectNameSingular),
      ).map(([objectNameSingular, objectSearchResultItems]) => {
        const objectMetadataItem = readableObjectMetadataItems.find(
          (item) => item.nameSingular === objectNameSingular,
        );

        return {
          objectNameSingular,
          objectLabelPlural:
            objectMetadataItem?.labelPlural ?? objectNameSingular,
          objectMetadataItem,
          searchResultItems: objectSearchResultItems,
        };
      }),
    [otherSearchResultItems, readableObjectMetadataItems],
  );

  const selectableItemIds = useMemo(
    () => [
      ...suggestedSearchResultItems.map((item) => item.id),
      ...searchResultItemGroups.flatMap((searchResultItemGroup) =>
        searchResultItemGroup.searchResultItems.map((item) => item.id),
      ),
    ],
    [suggestedSearchResultItems, searchResultItemGroups],
  );

  const previewAnchorRef = useRef<HTMLDivElement>(null);

  const previewedItem = useSidePanelSearchRecordPreviewItem(searchResultItems);

  const shouldDisplayPreview = !isMobile && isDefined(previewedItem);

  return (
    <>
      <ToastOnQueryErrorEffect error={error} />

      <SidePanelList
        selectableItemIds={selectableItemIds}
        loading={loading || isWaitingForDebouncedSearch}
        noResults={noResults}
      >
        <SidePanelSearchRecordSuggestedSection
          searchResultItems={suggestedSearchResultItems}
          previewedItemId={previewedItem?.id}
          previewAnchorRef={previewAnchorRef}
        />
        {searchResultItemGroups.map((searchResultItemGroup) => (
          <SidePanelSearchRecordObjectSection
            key={searchResultItemGroup.objectNameSingular}
            searchResultItemGroup={searchResultItemGroup}
            previewedItemId={previewedItem?.id}
            previewAnchorRef={previewAnchorRef}
          />
        ))}
      </SidePanelList>

      {shouldDisplayPreview && (
        <Tooltip.Root key={previewedItem.id} open>
          <Tooltip.Portal>
            <Tooltip.Positioner
              anchor={previewAnchorRef}
              side="left"
              align="start"
              sideOffset={16}
            >
              <Tooltip.Popup
                maxWidth={SIDE_PANEL_SEARCH_RECORD_PREVIEW_WIDTH}
                className={previewTooltipClass}
              >
                <SidePanelSearchRecordPreviewCard
                  key={previewedItem.recordId}
                  objectNameSingular={previewedItem.objectNameSingular}
                  recordId={previewedItem.recordId}
                  label={previewedItem.label}
                />
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
      )}
    </>
  );
};
