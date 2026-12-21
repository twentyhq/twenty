import { type ReactNode } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { ObjectSortDropdownButton } from '@/object-record/object-sort-dropdown/components/ObjectSortDropdownButton';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { TopBar } from '@/ui/layout/top-bar/components/TopBar';
import { ViewBarPageTitle } from '@/views/components/ViewBarPageTitle';
import { ViewPickerDropdown } from '@/views/view-picker/components/ViewPickerDropdown';

import { ObjectFilterDropdownComponentInstanceContext } from '@/object-record/object-filter-dropdown/states/contexts/ObjectFilterDropdownComponentInstanceContext';
import { getObjectSortDropdownId } from '@/object-record/object-sort-dropdown/utils/getObjectSortDropdownId';
import { ObjectSortDropdownComponentInstanceContext } from '@/object-record/object-sort-dropdown/states/context/ObjectSortDropdownComponentInstanceContext';
import { ViewBarFilterDropdown } from '@/views/components/ViewBarFilterDropdown';
import { ViewBarRecordFieldEffect } from '@/views/components/ViewBarRecordFieldEffect';
import { getViewBarFilterDropdownId } from '@/views/utils/getViewBarFilterDropdownId';
import { UpdateViewButtonGroup } from './UpdateViewButtonGroup';
import { ViewBarDetails } from './ViewBarDetails';

type ViewBarProps = {
  viewBarId: string;
  className?: string;
  optionsDropdownButton: ReactNode;
  isReadOnly?: boolean;
};

export const ViewBar = ({
  viewBarId,
  className,
  optionsDropdownButton,
  isReadOnly = false,
}: ViewBarProps) => {
  const { objectNamePlural, objectNameSingular, recordIndexId } =
    useRecordIndexContextOrThrow();

  if (!objectNamePlural) {
    return;
  }

  if (isReadOnly) {
    return (
      <TopBar className={className} leftComponent={<ViewPickerDropdown />} />
    );
  }

  const shouldShowViewControls =
    objectNameSingular !== StandardObjectNameSingular.InboxThread;

  return (
    <ObjectSortDropdownComponentInstanceContext.Provider
      value={{ instanceId: getObjectSortDropdownId(recordIndexId) }}
    >
      <ViewBarRecordFieldEffect />
      <ViewBarPageTitle />
      <TopBar
        className={className}
        leftComponent={<ViewPickerDropdown />}
        rightComponent={
          shouldShowViewControls && (
            <>
              <ObjectFilterDropdownComponentInstanceContext.Provider
                value={{
                  instanceId: getViewBarFilterDropdownId(recordIndexId),
                }}
              >
                <ViewBarFilterDropdown />
              </ObjectFilterDropdownComponentInstanceContext.Provider>
              <ObjectSortDropdownButton />
              {optionsDropdownButton}
            </>
          )
        }
        bottomComponent={
          shouldShowViewControls && (
            <ViewBarDetails
              hasFilterButton
              viewBarId={viewBarId}
              objectNamePlural={objectNamePlural}
              rightComponent={<UpdateViewButtonGroup />}
            />
          )
        }
      />
    </ObjectSortDropdownComponentInstanceContext.Provider>
  );
};
