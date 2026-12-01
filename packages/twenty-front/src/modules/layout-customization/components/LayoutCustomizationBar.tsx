import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  AnimatePresence,
  animate,
  motion,
  useDragControls,
  useMotionValue,
} from 'framer-motion';
import { useAtomValue } from 'jotai';
import { type PointerEvent, type RefObject, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconCheck, IconGripVertical, IconPaint } from 'twenty-ui/icon';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { LayoutCustomizationBarMenuDropdown } from '@/layout-customization/components/LayoutCustomizationBarMenuDropdown';
import { LayoutCustomizationBarResetConfirmationModal } from '@/layout-customization/components/LayoutCustomizationBarResetConfirmationModal';
import { LAYOUT_CUSTOMIZATION_BAR_HOME_SNAP_DISTANCE } from '@/layout-customization/constants/LayoutCustomizationBarHomeSnapDistance';
import { useCancelLayoutCustomization } from '@/layout-customization/hooks/useCancelLayoutCustomization';
import { useIsLayoutCustomizationDirty } from '@/layout-customization/hooks/useIsLayoutCustomizationDirty';
import { useSaveLayoutCustomization } from '@/layout-customization/hooks/useSaveLayoutCustomization';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { PageLayoutType } from '~/generated-metadata/graphql';

const StyledLayer = styled.div`
  align-items: flex-start;
  display: flex;
  inset: 0;
  justify-content: center;
  padding-top: ${themeCssVariables.spacing['1.5']};
  pointer-events: none;
  position: absolute;
  z-index: ${RootStackingContextZIndices.LayoutCustomizationBar};
`;

const StyledIsland = styled(motion.div)`
  --t-corner-shape: round;
  --tw-button-radius: ${themeCssVariables.border.radius.pill};

  align-items: center;
  background: ${themeCssVariables.color.blue};
  border-radius: ${themeCssVariables.border.radius.pill};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.onAccent};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  height: ${themeCssVariables.spacing[9]};
  max-width: calc(100% - ${themeCssVariables.spacing[4]});
  padding: 0 ${themeCssVariables.spacing['1.5']};
  pointer-events: auto;
  user-select: none;
`;

const StyledDragHandle = styled.div`
  align-items: center;
  border-radius: ${themeCssVariables.border.radius.pill};
  cursor: grab;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[6]};
  justify-content: center;
  opacity: 0.7;
  touch-action: none;
  width: ${themeCssVariables.spacing[5]};

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
    opacity: 1;
  }

  &:active {
    cursor: grabbing;
  }
`;

const StyledTitle = styled.div`
  align-items: center;
  display: flex;
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;

  & > svg {
    flex-shrink: 0;
  }
`;

const StyledTitleText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledActions = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
  margin-left: ${themeCssVariables.spacing[1]};
`;

const StyledSeparator = styled.div`
  background: currentColor;
  height: ${themeCssVariables.spacing[4]};
  opacity: 0.3;
  width: 1px;
`;

type LayoutCustomizationBarContentProps = {
  dragConstraintsRef: RefObject<HTMLDivElement | null>;
};

const LayoutCustomizationBarContent = ({
  dragConstraintsRef,
}: LayoutCustomizationBarContentProps) => {
  const theme = useTheme();
  const { t } = useLingui();

  const { save, isSaving } = useSaveLayoutCustomization();
  const { cancel } = useCancelLayoutCustomization();
  const { isDirty } = useIsLayoutCustomizationDirty();

  const dragControls = useDragControls();
  const islandX = useMotionValue(0);
  const islandY = useMotionValue(0);

  const currentPageLayoutId = useAtomStateValue(currentPageLayoutIdState);
  const persistedPageLayout = useAtomValue(
    pageLayoutPersistedComponentState.atomFamily({
      instanceId: currentPageLayoutId ?? '',
    }),
  );
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const recordPageLayoutObject =
    isDefined(currentPageLayoutId) &&
    persistedPageLayout?.type === PageLayoutType.RECORD_PAGE
      ? objectMetadataItems.find(
          (item) => item.id === persistedPageLayout.objectMetadataId,
        )
      : undefined;

  const title = isDefined(recordPageLayoutObject)
    ? t`${recordPageLayoutObject.labelPlural} layout edition`
    : t`Layout customization`;

  const returnHome = () => {
    const transition = {
      duration: theme.animation.duration.normal,
      ease: 'easeInOut' as const,
    };

    animate(islandX, 0, transition);
    animate(islandY, 0, transition);
  };

  const handleDragEnd = () => {
    const distanceFromHome = Math.hypot(islandX.get(), islandY.get());

    if (distanceFromHome < LAYOUT_CUSTOMIZATION_BAR_HOME_SNAP_DISTANCE) {
      returnHome();
    }
  };

  const handleDragHandlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragControls.start(event);
  };

  return (
    <StyledIsland
      data-globally-prevent-click-outside="true"
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={dragConstraintsRef}
      onDragEnd={handleDragEnd}
      style={{ x: islandX, y: islandY }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: theme.animation.duration.normal,
        ease: 'easeInOut',
      }}
    >
      <Tooltip
        content={t`Drag to move`}
        description={t`Double-click to put it back`}
        delay={TooltipDelay.mediumDelay}
      >
        <StyledDragHandle
          aria-label={t`Move layout customization bar`}
          onPointerDown={handleDragHandlePointerDown}
          onDoubleClick={returnHome}
        >
          <IconGripVertical size={theme.icon.size.md} />
        </StyledDragHandle>
      </Tooltip>
      <StyledTitle>
        <IconPaint size={theme.icon.size.md} />
        <StyledTitleText>{title}</StyledTitleText>
      </StyledTitle>
      <StyledActions>
        {isDefined(recordPageLayoutObject) && (
          <>
            <LayoutCustomizationBarMenuDropdown />
            <StyledSeparator />
          </>
        )}
        <SaveAndCancelButtons
          onSave={save}
          onCancel={cancel}
          isSaveDisabled={!isDirty || isSaving}
          isCancelDisabled={isSaving}
          isLoading={isSaving}
          color="inherit"
          saveIcon={IconCheck}
        />
      </StyledActions>
      {isDefined(recordPageLayoutObject) && isDefined(currentPageLayoutId) && (
        <LayoutCustomizationBarResetConfirmationModal
          pageLayoutId={currentPageLayoutId}
        />
      )}
    </StyledIsland>
  );
};

export const LayoutCustomizationBar = () => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const layerRef = useRef<HTMLDivElement>(null);

  return (
    <StyledLayer ref={layerRef}>
      <AnimatePresence>
        {isLayoutCustomizationModeEnabled && (
          <LayoutCustomizationBarContent dragConstraintsRef={layerRef} />
        )}
      </AnimatePresence>
    </StyledLayer>
  );
};
