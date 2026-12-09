import { FrontComponentLoadErrorToastEffect } from '@/front-components/components/FrontComponentLoadErrorToastEffect';
import { useOnFrontComponentUpdated } from '@/front-components/hooks/useOnFrontComponentUpdated';
import { FrontComponentInstanceContext } from '@/front-components/states/contexts/FrontComponentInstanceContext';
import { frontComponentsSelector } from '@/front-components/states/frontComponentsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useQuery } from '@apollo/client/react';
import { Fragment, type ReactNode } from 'react';
import { type FrontComponentToolCall } from 'twenty-sdk/front-component';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type ApprovalCardPager } from 'twenty-ui/components/feedback';
import { FrontComponentRendererContent } from '@/front-components/components/FrontComponentRendererContent';
import { FrontComponentApplicationTokenPairEffect } from '@/front-components/components/FrontComponentApplicationTokenPairEffect';
import { FrontComponentRendererLoadingStatesResetEffect } from '@/front-components/components/FrontComponentRendererLoadingStatesResetEffect';
import { FrontComponentSourcesPreloadEffect } from '@/front-components/components/FrontComponentSourcesPreloadEffect';
import { frontComponentApplicationTokenPairLoadErrorComponentState } from '@/front-components/states/frontComponentApplicationTokenPairLoadErrorComponentState';
import { frontComponentInitialApplicationAccessTokenComponentState } from '@/front-components/states/frontComponentInitialApplicationAccessTokenComponentState';
import { frontComponentSourcesPreloadComponentState } from '@/front-components/states/frontComponentSourcesPreloadComponentState';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { FindOneFrontComponentDocument } from '~/generated-metadata/graphql';

type FrontComponentRendererProps = {
  hostInstanceId: string;
  frontComponentId: string;
  commandMenuItemId?: string;
  selectedRecordIds?: string[];
  selectedRecordsFilter?: RecordGqlOperationFilter | null;
  objectNameSingular?: string;
  timelineActivityId?: string;
  toolCall?: FrontComponentToolCall;
  onToolCallApprovalAnswer?: (response: ToolCallApprovalResponse) => void;
  toolCallRequestPager?: ApprovalCardPager;
  loadingFallback?: ReactNode;
  unavailableFallback?: ReactNode;
  errorFallback?: ReactNode;
  shouldPreventPageZoom?: boolean;
};

export const FrontComponentRenderer = ({
  hostInstanceId,
  frontComponentId,
  commandMenuItemId,
  selectedRecordIds,
  selectedRecordsFilter,
  objectNameSingular,
  timelineActivityId,
  toolCall,
  onToolCallApprovalAnswer,
  toolCallRequestPager,
  loadingFallback,
  unavailableFallback,
  errorFallback,
  shouldPreventPageZoom,
}: FrontComponentRendererProps) => {
  const frontComponentInstanceId = useWorkspaceSurfaceScopedComponentInstanceId(
    `${hostInstanceId}-${frontComponentId}`,
  );

  const { data, loading, error } = useQuery(FindOneFrontComponentDocument, {
    variables: { id: frontComponentId },
  });

  useOnFrontComponentUpdated({
    frontComponentId,
  });

  const frontComponentFromMetadataStore = useAtomStateValue(
    frontComponentsSelector,
  ).find((frontComponent) => frontComponent.id === frontComponentId);

  const frontComponentInitialApplicationAccessToken =
    useAtomComponentStateValue(
      frontComponentInitialApplicationAccessTokenComponentState,
      frontComponentInstanceId,
    );
  const frontComponentApplicationTokenPairLoadError =
    useAtomComponentStateValue(
      frontComponentApplicationTokenPairLoadErrorComponentState,
      frontComponentInstanceId,
    );
  const frontComponentSourcesPreload = useAtomComponentStateValue(
    frontComponentSourcesPreloadComponentState,
    frontComponentInstanceId,
  );

  const frontComponentFromFindOneQuery =
    loading || isDefined(error)
      ? undefined
      : (data?.frontComponent ?? undefined);

  const frontComponentFieldsNeededToStartLoading =
    frontComponentFromFindOneQuery ?? frontComponentFromMetadataStore;

  const isFrontComponentNotFound =
    !loading && !isDefined(frontComponentFromFindOneQuery);

  const isFrontComponentUnavailable =
    isFrontComponentNotFound ||
    isDefined(frontComponentApplicationTokenPairLoadError);

  const isReadyToRender =
    !isFrontComponentUnavailable &&
    isDefined(frontComponentFromFindOneQuery) &&
    isDefined(frontComponentInitialApplicationAccessToken) &&
    isDefined(frontComponentSourcesPreload);

  return (
    <FrontComponentInstanceContext.Provider
      value={{ instanceId: frontComponentInstanceId }}
    >
      <FrontComponentLoadErrorToastEffect
        errorMessage={
          error?.message ?? frontComponentApplicationTokenPairLoadError?.message
        }
      />
      {!isFrontComponentNotFound &&
        isDefined(frontComponentFieldsNeededToStartLoading) && (
          <Fragment key={frontComponentInstanceId}>
            <FrontComponentRendererLoadingStatesResetEffect />
            <FrontComponentApplicationTokenPairEffect
              applicationId={
                frontComponentFieldsNeededToStartLoading.applicationId
              }
            />
            <FrontComponentSourcesPreloadEffect
              frontComponentFieldsNeededToStartLoading={
                frontComponentFieldsNeededToStartLoading
              }
            />
          </Fragment>
        )}
      {isFrontComponentUnavailable && unavailableFallback}
      {!isFrontComponentUnavailable && !isReadyToRender && loadingFallback}
      {isReadyToRender && (
        <FrontComponentRendererContent
          key={frontComponentInstanceId}
          frontComponent={frontComponentFromFindOneQuery}
          applicationAccessToken={frontComponentInitialApplicationAccessToken}
          sourcesPreload={frontComponentSourcesPreload}
          commandMenuItemId={commandMenuItemId}
          selectedRecordIds={selectedRecordIds}
          selectedRecordsFilter={selectedRecordsFilter}
          objectNameSingular={objectNameSingular}
          timelineActivityId={timelineActivityId}
          toolCall={toolCall}
          onToolCallApprovalAnswer={onToolCallApprovalAnswer}
          toolCallRequestPager={toolCallRequestPager}
          loadingFallback={loadingFallback}
          errorFallback={errorFallback}
          shouldPreventPageZoom={shouldPreventPageZoom}
        />
      )}
    </FrontComponentInstanceContext.Provider>
  );
};
