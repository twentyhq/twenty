import { useCallback, useContext } from 'react';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { useAvailableComponentInstanceId } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceId';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';

import { useEnrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation } from '@/command-menu-item/engine-command/hooks/useEnrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation';
import { headlessCommandContextApisState } from '@/command-menu-item/engine-command/states/headlessCommandContextApisState';
import { buildHeadlessCommandContextApi } from '@/command-menu-item/engine-command/utils/buildHeadlessCommandContextApi';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import {
  type CommandMenuItemAvailabilityType,
  type EngineComponentKey,
  type CommandMenuItemPayload,
} from '~/generated-metadata/graphql';

type MountCommandParams = {
  engineCommandId: string;
  contextStoreInstanceId: string;
  engineComponentKey: EngineComponentKey;
  frontComponentId?: string;
  coreWorkflowVersionId?: string;
  availabilityType?: CommandMenuItemAvailabilityType;
  availabilityObjectMetadataId?: string | null;
  payload?: CommandMenuItemPayload | null;
  navigationTargetObjectMetadataId?: string | null;
  creationTargetObjectMetadataId?: string;
  isInSidePanel?: boolean;
};

export const useMountCommand = () => {
  const store = useStore();
  const splitViewPane = useContext(SplitViewPaneContext)?.pane;
  const viewInstanceId = useAvailableComponentInstanceId(
    ViewComponentInstanceContext,
  );

  const {
    enrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation,
  } = useEnrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation();

  const mountCommand = useCallback(
    async ({
      engineCommandId,
      contextStoreInstanceId,
      engineComponentKey,
      frontComponentId,
      coreWorkflowVersionId,
      availabilityType,
      availabilityObjectMetadataId,
      payload,
      navigationTargetObjectMetadataId,
      creationTargetObjectMetadataId,
      isInSidePanel,
    }: MountCommandParams) => {
      const headlessEngineCommandContextApi = buildHeadlessCommandContextApi({
        store,
        contextStoreInstanceId,
        engineComponentKey,
        payload,
        navigationTargetObjectMetadataId,
        creationTargetObjectMetadataId,
        isInSidePanel,
        splitViewPane,
        viewInstanceId,
      });

      const commandState = isDefined(frontComponentId)
        ? { ...headlessEngineCommandContextApi, frontComponentId }
        : isDefined(coreWorkflowVersionId) && isDefined(availabilityType)
          ? await enrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation(
              {
                headlessEngineCommandContextApi,
                coreWorkflowVersionId,
                availabilityType,
                availabilityObjectMetadataId,
              },
            )
          : headlessEngineCommandContextApi;

      if (!isDefined(commandState)) {
        return;
      }

      store.set(headlessCommandContextApisState.atom, (previousMap) => {
        const newMap = new Map(previousMap);

        newMap.set(engineCommandId, commandState);

        return newMap;
      });
    },
    [
      store,
      splitViewPane,
      viewInstanceId,
      enrichHeadlessCommandContextApiWithWorkflowVersionTriggerInformation,
    ],
  );

  return mountCommand;
};
