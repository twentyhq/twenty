import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { ObjectOptionsDropdownContext } from '@/object-record/object-options-dropdown/states/contexts/ObjectOptionsDropdownContext';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useSidePanelSubPageHistory } from '@/side-panel/hooks/useSidePanelSubPageHistory';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';

const StyledContent = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
`;

type SidePanelViewSettingsFieldsContextProps = {
  children: ReactNode;
};

export const SidePanelViewSettingsFieldsContext = ({
  children,
}: SidePanelViewSettingsFieldsContextProps) => {
  const { recordIndexId, objectMetadataItem } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const { goBackFromSidePanelSubPage } = useSidePanelSubPageHistory();

  if (!isDefined(currentView)) {
    return null;
  }

  return (
    <ObjectOptionsDropdownContext.Provider
      value={{
        viewType: currentView.type,
        objectMetadataItem,
        recordIndexId,
        currentContentId: 'fields',
        onContentChange: () => {},
        resetContent: goBackFromSidePanelSubPage,
        dropdownId: `view-settings-${recordIndexId}-fields`,
      }}
    >
      <StyledContent>{children}</StyledContent>
    </ObjectOptionsDropdownContext.Provider>
  );
};
