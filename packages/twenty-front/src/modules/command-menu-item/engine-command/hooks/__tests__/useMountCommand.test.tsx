import { headlessCommandContextApisState } from '@/command-menu-item/engine-command/states/headlessCommandContextApisState';
import { type HeadlessEngineCommandContextApi } from '@/command-menu-item/engine-command/types/HeadlessCommandContextApi';
import { useMountCommand } from '@/command-menu-item/engine-command/hooks/useMountCommand';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { renderHook, act } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import {
  CommandMenuItemAvailabilityType,
  EngineComponentKey,
} from '~/generated-metadata/graphql';

const mockEnrichFn = jest.fn();

jest.mock(
  '@/command-menu-item/engine-command/hooks/useEnrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation',
  () => ({
    useEnrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation:
      () => ({
        enrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation:
          mockEnrichFn,
      }),
  }),
);

const baseContextApi: HeadlessEngineCommandContextApi = {
  engineComponentKey: EngineComponentKey.CREATE_NEW_RECORD,
  contextStoreInstanceId: 'ctx-1',
  objectMetadataItem: null,
  coreObjectName: null,
  currentViewId: undefined,
  hasAnySoftDeleteFilterOnView: false,
  isInSidePanel: false,
  recordIndexId: null,
  targetedRecordsRule: { mode: 'selection', selectedRecordIds: [] },
  selectedRecords: [],
  graphqlFilter: null,
  payload: null,
  navigationTargetObjectMetadataId: null,
};

const getWrapper =
  (store = createStore()) =>
  ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>{children}</JotaiProvider>
  );

describe('useMountCommand', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should mount with frontComponentId when provided', async () => {
    const store = createStore();
    const wrapper = getWrapper(store);

    const { result } = renderHook(() => useMountCommand(), { wrapper });

    await act(async () => {
      await result.current({
        engineCommandId: 'cmd-1',
        contextStoreInstanceId: 'ctx-1',
        engineComponentKey: EngineComponentKey.CREATE_NEW_RECORD,
        frontComponentId: 'front-comp-1',
      });
    });

    const map = store.get(headlessCommandContextApisState.atom);

    expect(map.get('cmd-1')).toEqual({
      ...baseContextApi,
      frontComponentId: 'front-comp-1',
    });
    expect(mockEnrichFn).not.toHaveBeenCalled();
  });

  it('should mount with workflow enrichment when coreWorkflowVersionId and availabilityType are provided', async () => {
    const store = createStore();
    const wrapper = getWrapper(store);

    const enrichedState = {
      ...baseContextApi,
      workflowId: 'workflow-1',
      workflowVersionId: 'wf-version-1',
      trigger: { type: 'MANUAL' },
      availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
    };
    mockEnrichFn.mockResolvedValue(enrichedState);

    const { result } = renderHook(() => useMountCommand(), { wrapper });

    await act(async () => {
      await result.current({
        engineCommandId: 'cmd-1',
        contextStoreInstanceId: 'ctx-1',
        engineComponentKey: EngineComponentKey.CREATE_NEW_RECORD,
        coreWorkflowVersionId: 'wf-version-1',
        availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
      });
    });

    const map = store.get(headlessCommandContextApisState.atom);

    expect(map.get('cmd-1')).toEqual(enrichedState);
    expect(mockEnrichFn).toHaveBeenCalledWith({
      headlessEngineCommandContextApi: baseContextApi,
      coreWorkflowVersionId: 'wf-version-1',
      availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
      availabilityObjectMetadataId: undefined,
    });
  });

  it('mounts the base command with the current widget view when the action outlives a view change', async () => {
    const store = createStore();
    let viewInstanceId = 'people-all';
    const { result, rerender } = renderHook(() => useMountCommand(), {
      wrapper: ({ children }) => (
        <JotaiProvider store={store}>
          <ViewComponentInstanceContext.Provider
            value={{ instanceId: viewInstanceId }}
          >
            <SplitViewPaneContext.Provider
              value={{
                pane: 'second',
                isOtherPaneList: false,
                isOtherPaneHidden: false,
                toggleOtherPane: undefined,
                navigate: jest.fn(),
                closeSecondPane: jest.fn(),
              }}
            >
              {children}
            </SplitViewPaneContext.Provider>
          </ViewComponentInstanceContext.Provider>
        </JotaiProvider>
      ),
    });
    const mountCommand = result.current;
    viewInstanceId = 'people-team';
    rerender();
    await act(() =>
      mountCommand({
        engineCommandId: 'cmd-1',
        contextStoreInstanceId: 'ctx-1',
        engineComponentKey: EngineComponentKey.CREATE_NEW_RECORD,
      }),
    );
    expect(
      store.get(headlessCommandContextApisState.atom).get('cmd-1'),
    ).toEqual({
      ...baseContextApi,
      recordIndexId: 'people-team',
      splitViewPane: 'second',
    });
    expect(mockEnrichFn).not.toHaveBeenCalled();
  });

  it('should not set state when workflow enrichment returns undefined', async () => {
    const store = createStore();
    const wrapper = getWrapper(store);

    mockEnrichFn.mockResolvedValue(undefined);

    const { result } = renderHook(() => useMountCommand(), { wrapper });

    await act(async () => {
      await result.current({
        engineCommandId: 'cmd-1',
        contextStoreInstanceId: 'ctx-1',
        engineComponentKey: EngineComponentKey.CREATE_NEW_RECORD,
        coreWorkflowVersionId: 'wf-version-1',
        availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
      });
    });

    const map = store.get(headlessCommandContextApisState.atom);

    expect(map.has('cmd-1')).toBe(false);
  });
});
