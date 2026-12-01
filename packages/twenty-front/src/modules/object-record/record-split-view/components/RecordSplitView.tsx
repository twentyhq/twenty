import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { NavigatePreservingSearchAndHash } from '@/app/routing/components/NavigatePreservingSearchAndHash';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { RecordSplitViewListPane } from '@/object-record/record-split-view/components/RecordSplitViewListPane';
import { RecordSplitViewRecordPane } from '@/object-record/record-split-view/components/RecordSplitViewRecordPane';
import { RecordSplitViewContext } from '@/object-record/record-split-view/contexts/RecordSplitViewContext';
import { useIsRecordOpenedInSplitView } from '@/object-record/record-split-view/hooks/useIsRecordOpenedInSplitView';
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
  const isRecordOpenedInSplitView =
    useIsRecordOpenedInSplitView(objectMetadataItem);
  const [isListShown, setIsListShown] = useAtomFamilyState(
    isRecordSplitViewListShownFamilyState,
    objectMetadataItem.id,
  );
  const navigateApp = useNavigateApp();
  const [searchParams] = useSearchParams();

  if (isDefined(objectRecordId) && !isRecordOpenedInSplitView) {
    return (
      <NavigatePreservingSearchAndHash
        to={getAppPath(AppPath.RecordShowPage, {
          objectNameSingular: objectMetadataItem.nameSingular,
          objectRecordId,
        })}
      />
    );
  }

  return (
    <StyledSplitView>
      <RecordSplitViewListPane
        objectMetadataItem={objectMetadataItem}
        isRecordOpen={isDefined(objectRecordId)}
        isListShown={isListShown}
      >
        {children}
      </RecordSplitViewListPane>
      {isDefined(objectRecordId) && (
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
