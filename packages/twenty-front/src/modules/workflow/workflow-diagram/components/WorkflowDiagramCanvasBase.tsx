import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelWidthState } from '@/side-panel/states/sidePanelWidthState';
import { useListenToSidePanelClosing } from '@/ui/layout/side-panel/hooks/useListenToSidePanelClosing';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { flowComponentState } from '@/workflow/states/flowComponentState';
import { WorkflowDiagramRightClickCommandMenu } from '@/workflow/workflow-diagram/components/WorkflowDiagramRightClickCommandMenu';
import { WORKFLOW_DIAGRAM_EMPTY_NODE_DEFINITION } from '@/workflow/workflow-diagram/constants/WorkflowDiagramEmptyNodeDefinition';
import { useResetWorkflowInsertStepIds } from '@/workflow/workflow-diagram/hooks/useResetWorkflowInsertStepIds';
import { WorkflowDiagramAllowPageScrollContext } from '@/workflow/workflow-diagram/contexts/WorkflowDiagramAllowPageScrollContext';
import { useWorkflowDiagramScreenToFlowPosition } from '@/workflow/workflow-diagram/hooks/useWorkflowDiagramScreenToFlowPosition';
import { workflowDiagramComponentState } from '@/workflow/workflow-diagram/states/workflowDiagramComponentState';
import { workflowDiagramPanOnDragComponentState } from '@/workflow/workflow-diagram/states/workflowDiagramPanOnDragComponentState';
import { workflowDiagramWaitingNodesDimensionsComponentState } from '@/workflow/workflow-diagram/states/workflowDiagramWaitingNodesDimensionsComponentState';
import { workflowReconnectingEdgeComponentState } from '@/workflow/workflow-diagram/states/workflowReconnectingEdgeComponentState';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';
import {
  type StartNodeCreationParams,
  type WorkflowConnection,
  type WorkflowDiagram,
  type WorkflowDiagramEdge,
  type WorkflowDiagramEdgeType,
  type WorkflowDiagramNode,
  type WorkflowDiagramNodeType,
} from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { assertWorkflowConnectionOrThrow } from '@/workflow/workflow-diagram/utils/assertWorkflowConnectionOrThrow';
import { getDisplayedWorkflowDiagram } from '@/workflow/workflow-diagram/utils/getDisplayedWorkflowDiagram';
import { getWorkflowReconnectionForbiddenTargetStepIds } from '@/workflow/workflow-diagram/utils/getWorkflowReconnectionForbiddenTargetStepIds';
import { WorkflowDiagramConnection } from '@/workflow/workflow-diagram/workflow-edges/components/WorkflowDiagramConnection';
import { WorkflowDiagramCustomMarkers } from '@/workflow/workflow-diagram/workflow-edges/components/WorkflowDiagramCustomMarkers';
import { EDGE_BRANCH_ARROW_MARKER } from '@/workflow/workflow-diagram/workflow-edges/constants/EdgeBranchArrowMarker';
import { useEdgeState } from '@/workflow/workflow-diagram/workflow-edges/hooks/useEdgeState';
import { type WorkflowDiagramEdgeComponentProps } from '@/workflow/workflow-diagram/workflow-edges/types/WorkflowDiagramEdgeComponentProps';
import { getConnectionOptionsForSourceHandle } from '@/workflow/workflow-diagram/workflow-edges/utils/getConnectionOptionsForSourceHandle';
import { WORKFLOW_DIAGRAM_NODE_DEFAULT_SOURCE_HANDLE_ID } from '@/workflow/workflow-diagram/workflow-nodes/constants/WorkflowDiagramNodeDefaultSourceHandleId';
import { WORKFLOW_DIAGRAM_NODE_DEFAULT_TARGET_HANDLE_ID } from '@/workflow/workflow-diagram/workflow-nodes/constants/WorkflowDiagramNodeDefaultTargetHandleId';
import { workflowInsertStepIdsComponentState } from '@/workflow/workflow-steps/states/workflowInsertStepIdsComponentState';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  Background,
  ReactFlow,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type FitViewOptions,
  type NodeChange,
  type NodeDimensionChange,
  type NodeOrigin,
  type NodeProps,
  type OnBeforeDelete,
  type OnConnectStartParams,
  type OnDelete,
  type OnNodeDrag,
  type OnReconnect,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useStore } from 'jotai';
import React, {
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { WORKFLOW_DIAGRAM_DEFAULT_NODE_DIMENSIONS } from 'twenty-shared/workflow';
import { Tag, type TagColor } from 'twenty-ui/primitives/data-display';
import {
  useTheme,
  useThemeColorScheme,
  themeCssVariables,
} from 'twenty-ui/theme';
const StyledResetReactflowStyles = styled.div`
  --xy-node-background-color: none;
  --xy-node-border: none;
  --xy-node-border-radius: none;

  /* Below we reset the default styling of Reactflow */
  .react-flow__node-input,
  .react-flow__node-default,
  .react-flow__node-output,
  .react-flow__node-group {
    padding: 0;
    text-align: start;
    white-space: nowrap;
    width: auto;
  }

  --xy-node-boxshadow-hover: none;
  --xy-node-boxshadow-selected: none;
  height: 100%;
  position: relative;
  width: 100%;
`;

const StyledStatusTagContainer = styled.div`
  align-items: center;
  box-sizing: border-box;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  left: 0;
  max-width: 100%;
  padding: ${themeCssVariables.spacing[4]};
  position: absolute;
  top: 0;
`;

const defaultFitViewOptions = {
  minZoom: 1,
  maxZoom: 1,
} satisfies FitViewOptions;

const CENTERED_NODE_ORIGIN = [0.5, 0.5] satisfies NodeOrigin;

const CREATED_NODE_TOP_EDGE_DISTANCE_BELOW_CONNECTION_DROP = 50;

export const WorkflowDiagramCanvasBase = ({
  nodeTypes,
  edgeTypes,
  children,
  tagContainerTestId,
  tagColor,
  tagText,
  tagDescription,
  onInit,
  onConnect,
  onDeleteEdge,
  onNodeDragStop,
  onReconnect,
  startNodeCreation,
  handlePaneContextMenu,
  nodesConnectable = false,
  nodesDraggable = false,
  shouldUnselectNodeOnSidePanelClose = true,
}: {
  nodeTypes: Partial<
    Record<
      WorkflowDiagramNodeType,
      React.ComponentType<
        NodeProps & {
          data: any;
          type: any;
        }
      >
    >
  >;
  edgeTypes: Partial<
    Record<
      WorkflowDiagramEdgeType,
      React.ComponentType<
        WorkflowDiagramEdgeComponentProps & {
          data: any;
          type: any;
        }
      >
    >
  >;
  children?: React.ReactNode;
  tagContainerTestId: string;
  tagColor: TagColor;
  tagText: string;
  tagDescription?: ReactNode;
  onInit?: () => void;
  onConnect?: (params: WorkflowConnection) => void;
  onDeleteEdge?: (edge: WorkflowDiagramEdge) => void;
  onNodeDragStop?: OnNodeDrag<WorkflowDiagramNode>;
  onReconnect?: OnReconnect<WorkflowDiagramEdge>;
  startNodeCreation?: (params: StartNodeCreationParams) => void;
  nodesConnectable?: boolean;
  nodesDraggable?: boolean;
  shouldUnselectNodeOnSidePanelClose?: boolean;
  handlePaneContextMenu?: ({
    x,
    y,
    event,
  }: {
    x: number;
    y: number;
    event: MouseEvent | React.MouseEvent<Element, MouseEvent>;
  }) => void;
}) => {
  const { t } = useLingui();
  const theme = useTheme();
  const colorScheme = useThemeColorScheme();
  const allowPageScroll = useContext(WorkflowDiagramAllowPageScrollContext);
  const store = useStore();
  const reactflow = useReactFlow();

  const workflowDiagram = useAtomComponentStateValue(
    workflowDiagramComponentState,
  );
  const flow = useAtomComponentStateValue(flowComponentState);
  const flowCallbackState =
    useAtomComponentStateCallbackState(flowComponentState);
  const workflowDiagramPanOnDrag = useAtomComponentStateValue(
    workflowDiagramPanOnDragComponentState,
  );
  const workflowDiagramCallbackState = useAtomComponentStateCallbackState(
    workflowDiagramComponentState,
  );
  const setWorkflowDiagram = useSetAtomComponentState(
    workflowDiagramComponentState,
  );
  const setWorkflowSelectedNode = useSetAtomComponentState(
    workflowSelectedNodeComponentState,
  );
  const { resetWorkflowInsertStepIds } = useResetWorkflowInsertStepIds();
  const workflowDiagramWaitingNodesDimensions =
    useAtomComponentStateCallbackState(
      workflowDiagramWaitingNodesDimensionsComponentState,
    );
  const setWorkflowDiagramWaitingNodesDimensions = useSetAtomComponentState(
    workflowDiagramWaitingNodesDimensionsComponentState,
  );

  const workflowInsertStepIds = useAtomComponentStateValue(
    workflowInsertStepIdsComponentState,
  );

  const { workflowDiagramScreenToFlowPosition } =
    useWorkflowDiagramScreenToFlowPosition();

  const { setEdgeHovered, clearEdgeHover } = useEdgeState();
  const setWorkflowReconnectingEdge = useSetAtomComponentState(
    workflowReconnectingEdgeComponentState,
  );
  const workflowReconnectingEdgeCallbackState =
    useAtomComponentStateCallbackState(workflowReconnectingEdgeComponentState);

  const [workflowDiagramFlowInitialized, setWorkflowDiagramFlowInitialized] =
    useState<boolean>(false);

  const [connectionStartInfo, setConnectionStartInfo] = useState<{
    nodeId: string;
    handleId: string;
    startPosition: { x: number; y: number };
  } | null>(null);

  const [emptyNodeMeasuredDimensions, setEmptyNodeMeasuredDimensions] =
    useState<{ width: number; height: number } | undefined>(undefined);

  const { nodes, edges } = useMemo(() => {
    if (!isDefined(workflowDiagram)) {
      return { nodes: [], edges: [] };
    }

    const displayedWorkflowDiagram = getDisplayedWorkflowDiagram({
      diagram: workflowDiagram,
      flow,
    });

    const nodes = [...displayedWorkflowDiagram.nodes];
    const edges = [...displayedWorkflowDiagram.edges];

    if (
      isDefined(workflowInsertStepIds.position) &&
      !isDefined(workflowInsertStepIds.nextStepId) &&
      !nodes.some((node) => node.id === workflowInsertStepIds.stepId)
    ) {
      const emptyNode = {
        ...WORKFLOW_DIAGRAM_EMPTY_NODE_DEFINITION,
        position: workflowInsertStepIds.position,
        measured: emptyNodeMeasuredDimensions,
        data: {
          ...WORKFLOW_DIAGRAM_EMPTY_NODE_DEFINITION.data,
          name: t`Add an Action`,
          position: workflowInsertStepIds.position,
        },
      };

      nodes.push(emptyNode);

      if (isDefined(workflowInsertStepIds.parentStepId)) {
        edges.push({
          id: 'empty-edge',
          type: 'blank',
          source: workflowInsertStepIds.parentStepId,
          sourceHandle: WORKFLOW_DIAGRAM_NODE_DEFAULT_SOURCE_HANDLE_ID,
          target: WORKFLOW_DIAGRAM_EMPTY_NODE_DEFINITION.id,
          targetHandle: WORKFLOW_DIAGRAM_NODE_DEFAULT_TARGET_HANDLE_ID,
          markerStart: undefined,
          ...EDGE_BRANCH_ARROW_MARKER.Default,
          deletable: false,
          selectable: false,
          data: {
            edgeType: 'default',
          },
        });
      }
    }

    return { nodes, edges };
  }, [
    workflowDiagram,
    flow,
    workflowInsertStepIds,
    emptyNodeMeasuredDimensions,
    t,
  ]);

  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const { commandMenuContextApi } = useContext(CommandMenuContext);
  const isInSidePanel = commandMenuContextApi.isInSidePanel;

  const handleEdgesChange = (
    edgeChanges: Array<EdgeChange<WorkflowDiagramEdge>>,
  ) => {
    setWorkflowDiagram((diagram) => {
      if (!isDefined(diagram)) {
        throw new Error(
          doNotTranslate(
            'It must be impossible for the edges to be updated if the diagram is not defined yet. Be sure the diagram is rendered only when defined.',
          ),
        );
      }

      return {
        ...diagram,
        edges: applyEdgeChanges(edgeChanges, diagram.edges),
      };
    });
  };

  useListenToSidePanelClosing(() => {
    resetWorkflowInsertStepIds();

    if (shouldUnselectNodeOnSidePanelClose) {
      setWorkflowSelectedNode(undefined);
    }
  });

  const containerRef = useRef<HTMLDivElement>(null);

  const setFlowViewport = useCallback(
    ({
      workflowDiagramFlowInitialized,
      isSidePanelOpened,
      workflowDiagram,
      isInSidePanel,
    }: {
      workflowDiagramFlowInitialized: boolean;
      isSidePanelOpened: boolean;
      workflowDiagram: WorkflowDiagram | undefined;
      isInSidePanel: boolean;
    }) => {
      if (!isDefined(containerRef.current) || !workflowDiagramFlowInitialized) {
        return;
      }

      const currentViewport = reactflow.getViewport();
      const nodes = isDefined(workflowDiagram)
        ? getDisplayedWorkflowDiagram({
            diagram: workflowDiagram,
            flow: store.get(flowCallbackState),
          }).nodes
        : [];

      const canComputeNodesBounds = nodes.every((node) =>
        isDefined(node.measured),
      );

      if (!canComputeNodesBounds) {
        setWorkflowDiagramWaitingNodesDimensions(true);
        return;
      }

      setWorkflowDiagramWaitingNodesDimensions(false);

      const baseContainerWidth = containerRef.current.offsetWidth;
      const hasViewportBeenMoved = currentViewport.x !== 0;

      let adjustedContainerWidth = baseContainerWidth;

      const sidePanelWidth = store.get(sidePanelWidthState.atom);

      if (!isInSidePanel && isSidePanelOpened && hasViewportBeenMoved) {
        adjustedContainerWidth = baseContainerWidth - sidePanelWidth;
      } else if (!isInSidePanel && hasViewportBeenMoved) {
        adjustedContainerWidth = baseContainerWidth + sidePanelWidth;
      }

      const flowBounds = reactflow.getNodesBounds(nodes);
      const centeredXPosition =
        adjustedContainerWidth / 2 - flowBounds.width / 2 - flowBounds.x;

      reactflow.setViewport(
        {
          ...currentViewport,
          x: centeredXPosition,
          zoom: defaultFitViewOptions.maxZoom,
        },
        { duration: hasViewportBeenMoved ? 300 : 0 },
      );
    },
    [
      reactflow,
      setWorkflowDiagramWaitingNodesDimensions,
      store,
      flowCallbackState,
    ],
  );

  const handleSetFlowViewportOnChange = useCallback(
    ({
      workflowDiagramFlowInitialized,
      isSidePanelOpened,
      isInSidePanel,
    }: {
      workflowDiagramFlowInitialized: boolean;
      isSidePanelOpened: boolean;
      isInSidePanel: boolean;
    }) => {
      setFlowViewport({
        isInSidePanel,
        isSidePanelOpened,
        workflowDiagramFlowInitialized,
        workflowDiagram: store.get(workflowDiagramCallbackState),
      });
    },
    [setFlowViewport, workflowDiagramCallbackState, store],
  );

  useEffect(() => {
    handleSetFlowViewportOnChange({
      workflowDiagramFlowInitialized,
      isSidePanelOpened,
      isInSidePanel,
    });
  }, [
    handleSetFlowViewportOnChange,
    isSidePanelOpened,
    workflowDiagramFlowInitialized,
    isInSidePanel,
  ]);

  const handleNodesChanges = useCallback(
    (changes: NodeChange<WorkflowDiagramNode>[]) => {
      const existingWorkflowDiagram = store.get(workflowDiagramCallbackState);

      const measuredEmptyNodeDimensions = changes.findLast(
        (change): change is NodeDimensionChange =>
          change.type === 'dimensions' &&
          change.id === WORKFLOW_DIAGRAM_EMPTY_NODE_DEFINITION.id,
      )?.dimensions;

      if (isDefined(measuredEmptyNodeDimensions)) {
        setEmptyNodeMeasuredDimensions(measuredEmptyNodeDimensions);
      }

      const filteredChanges = changes.filter(
        (change) =>
          !(
            'id' in change &&
            change.id === WORKFLOW_DIAGRAM_EMPTY_NODE_DEFINITION.id
          ),
      );

      let updatedWorkflowDiagram = existingWorkflowDiagram;
      if (isDefined(existingWorkflowDiagram) && filteredChanges.length > 0) {
        updatedWorkflowDiagram = {
          ...existingWorkflowDiagram,
          nodes: applyNodeChanges(
            filteredChanges,
            existingWorkflowDiagram.nodes,
          ),
        };
      }

      store.set(workflowDiagramCallbackState, updatedWorkflowDiagram);

      const currentWorkflowDiagramWaitingNodesDimensions = store.get(
        workflowDiagramWaitingNodesDimensions,
      );
      if (!currentWorkflowDiagramWaitingNodesDimensions) {
        return;
      }

      setFlowViewport({
        isSidePanelOpened,
        workflowDiagramFlowInitialized,
        workflowDiagram: updatedWorkflowDiagram,
        isInSidePanel,
      });
    },
    [
      isSidePanelOpened,
      setFlowViewport,
      workflowDiagramFlowInitialized,
      workflowDiagramCallbackState,
      workflowDiagramWaitingNodesDimensions,
      isInSidePanel,
      store,
    ],
  );

  const handleInit = () => {
    if (!isDefined(containerRef.current)) {
      return;
    }

    setWorkflowDiagramFlowInitialized(true);

    onInit?.();
  };

  const onBeforeDelete: OnBeforeDelete<
    WorkflowDiagramNode,
    WorkflowDiagramEdge
  > = async ({ nodes, edges }) => {
    if (nodes.length === 0 && edges.length > 0) {
      return true;
    }

    return false;
  };

  const onDelete: OnDelete<WorkflowDiagramNode, WorkflowDiagramEdge> = async ({
    edges,
  }) => {
    if (!isDefined(onDeleteEdge)) {
      return;
    }

    for (const edge of edges) {
      onDeleteEdge(edge);
    }
  };

  const onPaneContextMenu = useCallback(
    (event: MouseEvent | React.MouseEvent<Element, MouseEvent>) => {
      event.preventDefault();

      const bounds = containerRef.current?.getBoundingClientRect();
      if (!bounds) {
        return;
      }

      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;

      handlePaneContextMenu?.({ x, y, event });
    },
    [handlePaneContextMenu],
  );

  const onEdgeMouseEnter = useCallback(
    (
      _: React.MouseEvent<Element, MouseEvent>,
      hoveredEdge: WorkflowDiagramEdge,
    ) => {
      setEdgeHovered({
        source: hoveredEdge.source,
        target: hoveredEdge.target,
        sourceHandle: hoveredEdge.sourceHandle,
        targetHandle: hoveredEdge.targetHandle,
      });
    },
    [setEdgeHovered],
  );

  const onEdgeMouseLeave = useCallback(() => {
    clearEdgeHover();
  }, [clearEdgeHover]);

  const handleConnectStart = (
    event: MouseEvent | TouchEvent,
    params: OnConnectStartParams,
  ) => {
    if (isDefined(params.nodeId) && isDefined(params.handleId)) {
      const clientX =
        event instanceof MouseEvent ? event.clientX : event.touches[0]?.clientX;
      const clientY =
        event instanceof MouseEvent ? event.clientY : event.touches[0]?.clientY;
      if (
        !isDefined(clientX) ||
        !isDefined(clientY) ||
        !isDefined(containerRef.current)
      ) {
        return;
      }

      const bounds = containerRef.current.getBoundingClientRect();

      setConnectionStartInfo({
        nodeId: params.nodeId,
        handleId: params.handleId,
        startPosition: {
          x: clientX - bounds.left,
          y: clientY - bounds.top,
        },
      });
    }
  };

  const handleConnect = (connection: Connection) => {
    assertWorkflowConnectionOrThrow(connection);
    setConnectionStartInfo(null);
    onConnect?.(connection);
  };

  const handleConnectEnd = (event: MouseEvent | TouchEvent) => {
    let startInfo = connectionStartInfo;

    setConnectionStartInfo((prev) => {
      startInfo = prev;
      return null;
    });

    if (
      isDefined(store.get(workflowReconnectingEdgeCallbackState)) ||
      !isDefined(startInfo) ||
      !isDefined(startNodeCreation) ||
      !(event instanceof MouseEvent) ||
      !isDefined(containerRef.current)
    ) {
      return;
    }

    const bounds = containerRef.current.getBoundingClientRect();

    const screenPosition = {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    };

    const MIN_DRAG_DISTANCE = 5;
    const deltaX = screenPosition.x - startInfo.startPosition.x;
    const deltaY = screenPosition.y - startInfo.startPosition.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    if (distance < MIN_DRAG_DISTANCE) {
      return;
    }

    const flowPosition = workflowDiagramScreenToFlowPosition(screenPosition);

    if (!isDefined(flowPosition)) {
      return;
    }

    startNodeCreation({
      parentStepId: startInfo.nodeId,
      nextStepId: undefined,
      position: {
        x: flowPosition.x,
        y:
          flowPosition.y +
          CREATED_NODE_TOP_EDGE_DISTANCE_BELOW_CONNECTION_DROP +
          WORKFLOW_DIAGRAM_DEFAULT_NODE_DIMENSIONS.height / 2,
      },
      connectionOptions: getConnectionOptionsForSourceHandle({
        sourceHandleId: startInfo.handleId,
      }),
    });
  };

  return (
    <StyledResetReactflowStyles ref={containerRef}>
      <WorkflowDiagramCustomMarkers />

      <ReactFlow
        onInit={handleInit}
        minZoom={defaultFitViewOptions.minZoom}
        maxZoom={defaultFitViewOptions.maxZoom}
        defaultViewport={{ x: 0, y: 150, zoom: defaultFitViewOptions.maxZoom }}
        nodeOrigin={CENTERED_NODE_ORIGIN}
        nodeTypes={nodeTypes}
        // @ts-expect-error We override Reactflow types for sourceHandle and targetHandle to be required
        edgeTypes={edgeTypes}
        nodes={nodes}
        edges={edges}
        onEdgeMouseEnter={onEdgeMouseEnter}
        onEdgeMouseLeave={onEdgeMouseLeave}
        onNodesChange={handleNodesChanges}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onConnectStart={handleConnectStart}
        onConnectEnd={handleConnectEnd}
        onReconnect={onReconnect}
        onReconnectStart={(_, edge) => {
          setWorkflowReconnectingEdge({
            ...edge,
            forbiddenTargetStepIds: isDefined(flow)
              ? getWorkflowReconnectionForbiddenTargetStepIds({
                  flow,
                  sourceStepId: edge.source,
                })
              : new Set<string>(),
          });
          setConnectionStartInfo(null);
        }}
        onReconnectEnd={() => {
          setWorkflowReconnectingEdge(undefined);
          setConnectionStartInfo(null);
        }}
        onNodeDragStop={onNodeDragStop}
        onBeforeDelete={onBeforeDelete}
        onDelete={onDelete}
        selectNodesOnDrag={false}
        proOptions={{ hideAttribution: true }}
        multiSelectionKeyCode={null}
        nodesFocusable={false}
        nodesDraggable={nodesDraggable}
        edgesFocusable={isDefined(onDeleteEdge)}
        panOnDrag={workflowDiagramPanOnDrag}
        panOnScroll={!allowPageScroll}
        onPaneContextMenu={onPaneContextMenu}
        nodesConnectable={nodesConnectable}
        paneClickDistance={10} // Fix small unwanted user dragging does not select node
        preventScrolling={!allowPageScroll}
        connectionLineComponent={WorkflowDiagramConnection}
        connectionRadius={0}
        colorMode={colorScheme}
      >
        <Background color={theme.border.color.medium} size={2} />

        {children}
      </ReactFlow>

      {isDefined(handlePaneContextMenu) && (
        <WorkflowDiagramRightClickCommandMenu />
      )}

      <StyledStatusTagContainer data-testid={tagContainerTestId}>
        <Tag color={tagColor}>{tagText}</Tag>
        {tagDescription}
      </StyledStatusTagContainer>
    </StyledResetReactflowStyles>
  );
};
