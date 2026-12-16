import { LazyFrontComponentRenderer } from '@/front-components/components/LazyFrontComponentRenderer';
import { styled } from '@linaria/react';
import { Suspense } from 'react';

import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { CommandComponentInstanceContext } from '@/command-menu-item/engine-command/states/contexts/CommandComponentInstanceContext';
import { isHeadlessFrontComponentCommandContextApi } from '@/command-menu-item/engine-command/utils/isHeadlessFrontComponentCommandContextApi';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { doNotTranslate } from 'twenty-shared/i18n';
import { themeCssVariables } from 'twenty-ui/theme';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

// Sized by what the component renders, so a headless command that renders
// nothing stays invisible. It lives beside the router outlet, so page changes
// never unmount it.
const StyledFrontComponentDock = styled.div`
  bottom: ${themeCssVariables.spacing[4]};
  max-height: calc(100vh - ${themeCssVariables.spacing[8]});
  position: fixed;
  right: ${themeCssVariables.spacing[4]};
  z-index: 30;
`;

export const HeadlessFrontComponentRendererEngineCommand = () => {
  const commandMenuItemId = useAvailableComponentInstanceIdOrThrow(
    CommandComponentInstanceContext,
  );
  const isFrontComponentDockEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_FRONT_COMPONENT_DOCK_ENABLED,
  );

  const context = useHeadlessCommandContextApi();

  if (!isHeadlessFrontComponentCommandContextApi(context)) {
    throw new Error(
      doNotTranslate(
        'Context is not a headless front component command context API',
      ),
    );
  }

  const selectedRecordIds = context.selectedRecords.map((record) => record.id);

  const renderer = (
    <Suspense fallback={null}>
      <LazyFrontComponentRenderer
        hostInstanceId={`command-menu-item-${commandMenuItemId}`}
        frontComponentId={context.frontComponentId}
        commandMenuItemId={commandMenuItemId}
        selectedRecordIds={selectedRecordIds}
        selectedRecordsFilter={context.graphqlFilter}
        objectNameSingular={context.objectMetadataItem?.nameSingular}
      />
    </Suspense>
  );

  if (!isFrontComponentDockEnabled) {
    return renderer;
  }

  return <StyledFrontComponentDock>{renderer}</StyledFrontComponentDock>;
};
