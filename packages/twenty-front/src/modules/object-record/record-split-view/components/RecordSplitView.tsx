import { styled } from '@linaria/react';
import { type ReactNode, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { RecordSplitViewListPane } from '@/object-record/record-split-view/components/RecordSplitViewListPane';
import { RecordSplitViewRecordPane } from '@/object-record/record-split-view/components/RecordSplitViewRecordPane';
import { RecordSplitViewContext } from '@/object-record/record-split-view/contexts/RecordSplitViewContext';
import { isRecordSplitViewListShownFamilyState } from '@/object-record/record-split-view/states/isRecordSplitViewListShownFamilyState';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useNavigateApp } from '~/hooks/useNavigateApp';

const StyledSplitView = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
`;

type RecordSplitViewProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectRecordId: string | undefined;
  children: ReactNode;
};

export const RecordSplitView = ({
  objectMetadataItem,
  objectRecordId,
  children,
}: RecordSplitViewProps) => {
  const [isListShown, setIsListShown] = useAtomFamilyState(
    isRecordSplitViewListShownFamilyState,
    objectMetadataItem.id,
  );
  const navigateApp = useNavigateApp();
  const [searchParams] = useSearchParams();
  const splitViewRef = useRef<HTMLDivElement>(null);

  const isRecordOpen = isDefined(objectRecordId);

  return (
    <StyledSplitView ref={splitViewRef}>
      <RecordSplitViewListPane
        objectMetadataItem={objectMetadataItem}
        splitViewRef={splitViewRef}
        isRecordOpen={isRecordOpen}
        isListShown={isListShown}
      >
        {children}
      </RecordSplitViewListPane>
      {isRecordOpen && (
        <RecordSplitViewContext.Provider
          value={{
            isListShown,
            toggleList: () => setIsListShown(!isListShown),
            closeRecord: () =>
              navigateApp(
                AppPath.RecordIndexPage,
                { objectNamePlural: objectMetadataItem.namePlural },
                Object.fromEntries(searchParams),
              ),
          }}
        >
          <RecordSplitViewRecordPane
            objectMetadataItem={objectMetadataItem}
            objectRecordId={objectRecordId}
          />
        </RecordSplitViewContext.Provider>
      )}
    </StyledSplitView>
  );
};
