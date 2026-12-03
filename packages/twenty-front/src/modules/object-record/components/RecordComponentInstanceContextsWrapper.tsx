import { RecordCalendarComponentInstanceContext } from '@/object-record/record-calendar/states/contexts/RecordCalendarComponentInstanceContext';
import { RecordFieldsComponentInstanceContext } from '@/object-record/record-field/states/context/RecordFieldsComponentInstanceContext';
import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { RecordFilterGroupsComponentInstanceContext } from '@/object-record/record-filter-group/states/context/RecordFilterGroupsComponentInstanceContext';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { RecordFiltersComponentInstanceContext } from '@/object-record/record-filter/states/context/RecordFiltersComponentInstanceContext';
import { RecordSortsComponentInstanceContext } from '@/object-record/record-sort/states/context/RecordSortsComponentInstanceContext';
import { type PropsWithChildren, useMemo } from 'react';

export type RecordComponentInstanceContextsWrapperProps = PropsWithChildren<{
  componentInstanceId: string;
}>;

export const RecordComponentInstanceContextsWrapper = ({
  componentInstanceId,
  children,
}: RecordComponentInstanceContextsWrapperProps) => {
  const componentInstanceContextValue = useMemo(
    () => ({ instanceId: componentInstanceId }),
    [componentInstanceId],
  );

  return (
    <RecordFilterGroupsComponentInstanceContext.Provider
      value={componentInstanceContextValue}
    >
      <RecordFiltersComponentInstanceContext.Provider
        value={componentInstanceContextValue}
      >
        <RecordSortsComponentInstanceContext.Provider
          value={componentInstanceContextValue}
        >
          <RecordFieldsComponentInstanceContext.Provider
            value={componentInstanceContextValue}
          >
            <RecordCalendarComponentInstanceContext.Provider
              value={componentInstanceContextValue}
            >
              <RecordListComponentInstanceContext.Provider
                value={componentInstanceContextValue}
              >
                <RecordSelectionComponentInstanceContext.Provider
                  value={componentInstanceContextValue}
                >
                  {children}
                </RecordSelectionComponentInstanceContext.Provider>
              </RecordListComponentInstanceContext.Provider>
            </RecordCalendarComponentInstanceContext.Provider>
          </RecordFieldsComponentInstanceContext.Provider>
        </RecordSortsComponentInstanceContext.Provider>
      </RecordFiltersComponentInstanceContext.Provider>
    </RecordFilterGroupsComponentInstanceContext.Provider>
  );
};
