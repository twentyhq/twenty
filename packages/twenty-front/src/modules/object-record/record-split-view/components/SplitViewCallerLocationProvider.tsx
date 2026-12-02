import { type ReactNode, useContext, useMemo } from 'react';
import { UNSAFE_LocationContext } from 'react-router-dom';
import { getSplitViewCallerState } from '@/object-record/record-split-view/utils/getSplitViewCallerState';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { SplitViewHistoryStateContext } from '@/object-record/record-split-view/contexts/SplitViewHistoryStateContext';

export const SplitViewCallerLocationProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const parentLocationContext = useContext(UNSAFE_LocationContext);
  const state = parentLocationContext.location.state;
  const { callerState, splitViewHistoryState } = useMemo(
    () => ({
      callerState: getSplitViewCallerState(state),
      splitViewHistoryState: getSplitViewHistoryState(state),
    }),
    [state],
  );
  const locationContext = useMemo(() => {
    if (Object.is(state, callerState)) {
      return parentLocationContext;
    }
    return {
      ...parentLocationContext,
      location: { ...parentLocationContext.location, state: callerState },
    };
  }, [callerState, state, parentLocationContext]);
  return (
    <SplitViewHistoryStateContext.Provider value={splitViewHistoryState}>
      <UNSAFE_LocationContext.Provider value={locationContext}>
        {children}
      </UNSAFE_LocationContext.Provider>
    </SplitViewHistoryStateContext.Provider>
  );
};
