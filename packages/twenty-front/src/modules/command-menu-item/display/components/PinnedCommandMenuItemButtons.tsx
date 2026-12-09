import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { CommandMenuItemRenderer } from '@/command-menu-item/display/components/CommandMenuItemRenderer';
import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { PinnedCommandMenuItemsInlineMeasurements } from '@/command-menu-item/display/components/PinnedCommandMenuItemsInlineMeasurements';
import { PINNED_COMMAND_MENU_ITEMS_GAP } from '@/command-menu-item/display/constants/PinnedCommandMenuItemsGap';
import { usePinnedCommandMenuItemsInlineLayout } from '@/command-menu-item/display/hooks/usePinnedCommandMenuItemsInlineLayout';
import { getLabelledPinnedCommandMenuItemId } from '@/command-menu-item/display/utils/getLabelledPinnedCommandMenuItemId';
import { getPinnedCommandMenuItemsLayoutKey } from '@/command-menu-item/display/utils/getPinnedCommandMenuItemsLayoutKey';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { NodeDimension } from '@/ui/utilities/dimensions/components/NodeDimension';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { motion } from 'framer-motion';
import { useContext, useMemo } from 'react';
import { useTheme } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';
import {
  type CommandMenuItemFieldsFragment,
  EngineComponentKey,
} from '~/generated-metadata/graphql';

const StyledCommandMenuItemContainer = styled(motion.div)`
  align-items: center;
  display: flex;
  justify-content: center;
`;

const StyledWrapper = styled.div`
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
`;

const StyledContainer = styled.div`
  display: flex;
  justify-content: flex-end;
  min-width: 0;
  width: 100%;
`;

const StyledItemsContainer = styled.div<{ shouldReverse: boolean }>`
  display: flex;
  flex-direction: ${({ shouldReverse }) =>
    shouldReverse ? 'row-reverse' : 'row'};
  gap: ${PINNED_COMMAND_MENU_ITEMS_GAP}px;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
`;

export const PinnedCommandMenuItemButtons = ({
  containerWidth,
  hiddenEngineComponentKey,
}: {
  // When set, the row shrinks to fit instead of stretching to measure free space, keeping sibling actions adjacent.
  containerWidth?: number;
  hiddenEngineComponentKey?: EngineComponentKey;
}) => {
  const theme = useTheme();
  const { commandMenuItems, containerType } = useContext(CommandMenuContext);
  const isMobile = useIsMobile();
  const pane = useContext(PaneContext);

  const isSidePanelFooter =
    containerType === CommandMenuItemContainerType.SidePanelFooter;

  // Headers keep their title even on mobile, so their actions stay icon-only; only the footer has a full row for a label.
  const shouldLabelSingleCommandMenuItem = isSidePanelFooter;

  const pinnedCommandMenuItems = useMemo(
    () =>
      commandMenuItems.filter(
        (item) =>
          item.isPinned === true &&
          item.engineComponentKey !== hiddenEngineComponentKey,
      ),
    [commandMenuItems, hiddenEngineComponentKey],
  );

  const labelledCommandMenuItemId = shouldLabelSingleCommandMenuItem
    ? getLabelledPinnedCommandMenuItemId(pinnedCommandMenuItems)
    : null;

  const shouldHideCommandMenuItemLabel = (commandMenuItemId: string) =>
    (isMobile && !isSidePanelFooter) ||
    (shouldLabelSingleCommandMenuItem &&
      commandMenuItemId !== labelledCommandMenuItemId);

  const {
    pinnedInlineCommandMenuItems,
    pinnedOverflowCommandMenuItems,
    onContainerDimensionChange,
    onCommandMenuItemDimensionChange,
  } = usePinnedCommandMenuItemsInlineLayout({
    pinnedCommandMenuItems,
    layoutKey: getPinnedCommandMenuItemsLayoutKey({
      isSidePanelFooter,
      panePosition: pane?.panePosition,
    }),
    containerWidth,
  });

  const isCommandMenuItemLabelled = (
    commandMenuItem: CommandMenuItemFieldsFragment,
  ) =>
    isDefined(commandMenuItem.shortLabel) &&
    !shouldHideCommandMenuItemLabel(commandMenuItem.id);

  // Labelled items last: rightmost in the footer, leftmost in the reversed header row.
  const displayedInlineCommandMenuItems = [
    ...pinnedInlineCommandMenuItems.filter(
      (item) => !isCommandMenuItemLabelled(item),
    ),
    ...pinnedInlineCommandMenuItems.filter(isCommandMenuItemLabelled),
  ];

  const inlineItemsRow = (
    <StyledItemsContainer shouldReverse={!isSidePanelFooter}>
      {displayedInlineCommandMenuItems.map((item) => (
        <StyledCommandMenuItemContainer
          key={item.id}
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 'unset', opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{
            duration: theme.animation.duration.instant,
            ease: 'easeInOut',
          }}
        >
          <CommandMenuItemRenderer
            item={item}
            shouldHideLabel={shouldHideCommandMenuItemLabel(item.id)}
            isPrimaryAction={
              item.engineComponentKey ===
                EngineComponentKey.CREATE_NEW_RECORD ||
              item.engineComponentKey === EngineComponentKey.COMPOSE_CAMPAIGN ||
              item.engineComponentKey ===
                EngineComponentKey.SEND_MESSAGE_CAMPAIGN
            }
          />
        </StyledCommandMenuItemContainer>
      ))}
    </StyledItemsContainer>
  );

  return (
    <>
      <PinnedCommandMenuItemsInlineMeasurements
        pinnedCommandMenuItems={[
          ...pinnedInlineCommandMenuItems,
          ...pinnedOverflowCommandMenuItems,
        ]}
        shouldHideCommandMenuItemLabel={shouldHideCommandMenuItemLabel}
        onPinnedCommandMenuItemDimensionChange={
          onCommandMenuItemDimensionChange
        }
      />
      {isDefined(containerWidth) ? (
        inlineItemsRow
      ) : (
        <StyledWrapper>
          <NodeDimension onDimensionChange={onContainerDimensionChange}>
            <StyledContainer>{inlineItemsRow}</StyledContainer>
          </NodeDimension>
        </StyledWrapper>
      )}
    </>
  );
};
