import { DropdownOnToggleEffect } from '@/ui/layout/dropdown/components/DropdownOnToggleEffect';
import { DropdownInternalContainer } from '@/ui/layout/dropdown/components/internal/DropdownInternalContainer';
import { DROPDOWN_BOUNDARY_BOTTOM_PADDING_DESKTOP } from '@/ui/layout/dropdown/constants/DropdownBoundaryBottomPaddingDesktop';
import { DROPDOWN_BOUNDARY_BOTTOM_PADDING_MOBILE } from '@/ui/layout/dropdown/constants/DropdownBoundaryBottomPaddingMobile';
import { DROPDOWN_BOUNDARY_HORIZONTAL_PADDING } from '@/ui/layout/dropdown/constants/DropdownBoundaryHorizontalPadding';
import { DROPDOWN_RESIZE_MIN_HEIGHT } from '@/ui/layout/dropdown/constants/DropdownResizeMinHeight';
import { DROPDOWN_RESIZE_MIN_WIDTH } from '@/ui/layout/dropdown/constants/DropdownResizeMinWidth';
import { DropdownComponentInstanceContext } from '@/ui/layout/dropdown/contexts/DropdownComponentInstanceContext';
import { useToggleDropdown } from '@/ui/layout/dropdown/hooks/useToggleDropdown';
import { dropdownMaxHeightComponentState } from '@/ui/layout/dropdown/states/internal/dropdownMaxHeightComponentState';
import { dropdownMaxWidthComponentState } from '@/ui/layout/dropdown/states/internal/dropdownMaxWidthComponentState';
import { dropdownYPositionComponentState } from '@/ui/layout/dropdown/states/internal/dropdownYPositionComponentState';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { type DropdownOffset } from '@/ui/layout/dropdown/types/DropdownOffset';
import { type GlobalHotkeysConfig } from '@/ui/utilities/hotkey/types/GlobalHotkeysConfig';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import {
  type Placement,
  autoUpdate,
  flip,
  offset,
  size,
  useFloating,
} from '@floating-ui/react';
import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
} from 'react';
import { flushSync } from 'react-dom';
import { type Keys } from 'react-hotkeys-hook';
import { isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

type Width = `${string}px` | `${number}%` | 'auto' | number;
const StyledDropdownFallbackAnchor = styled.div`
  left: 0;
  position: fixed;
  top: 0;
`;

const StyledClickableComponent = styled.div<{
  width?: Width;
  isClickDisabled: boolean;
}>`
  cursor: ${({ isClickDisabled }) => (isClickDisabled ? 'inherit' : 'pointer')};
  height: fit-content;
  width: ${({ width }) => width ?? 'auto'};
`;

export type DropdownProps = {
  clickableComponent?: ReactNode;
  clickableComponentWidth?: Width;
  clickableComponentRole?: 'button' | 'presentation';
  dropdownComponents: ReactNode;
  hotkey?: {
    key: Keys;
  };
  globalHotkeysConfig?: Partial<GlobalHotkeysConfig>;
  dropdownId: string;
  dropdownPlacement?: Placement;
  positionReference?: HTMLElement | null;
  dropdownOffset?: DropdownOffset;
  onClickOutside?: () => void;
  onClose?: () => void;
  onOpen?: () => void;
  excludedClickOutsideIds?: string[];
  isDropdownInModal?: boolean;
  disableClickForClickableComponent?: boolean;
  middlewareBoundaryPadding?: {
    right?: number;
    left?: number;
    bottomDesktop?: number;
    bottomMobile?: number;
  };
};

export const Dropdown = ({
  clickableComponent,
  dropdownComponents,
  hotkey,
  dropdownId,
  globalHotkeysConfig,
  dropdownPlacement = 'bottom-end',
  positionReference,
  dropdownOffset,
  onClickOutside,
  onClose,
  onOpen,
  clickableComponentWidth = 'auto',
  clickableComponentRole = 'button',
  excludedClickOutsideIds,
  isDropdownInModal = false,
  disableClickForClickableComponent = false,
  middlewareBoundaryPadding = {},
}: DropdownProps) => {
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    dropdownId,
  );

  const { toggleDropdown } = useToggleDropdown();

  const isUsingOffset =
    isDefined(dropdownOffset?.x) || isDefined(dropdownOffset?.y);

  const offsetMiddleware = isUsingOffset
    ? [
        offset({
          crossAxis: dropdownOffset?.x ?? 0,
          mainAxis: dropdownOffset?.y ?? 0,
        }),
      ]
    : [];

  const store = useStore();

  // floating-ui keeps the first size middleware (it compares functions by source),
  // so apply must read the current dropdownId instead of closing over it.
  const dropdownIdRef = useRef(dropdownId);

  useLayoutEffect(() => {
    dropdownIdRef.current = dropdownId;
  }, [dropdownId]);

  const isMobile = useIsMobile();
  const bottomAutoresizePadding = isMobile
    ? (middlewareBoundaryPadding.bottomMobile ??
      DROPDOWN_BOUNDARY_BOTTOM_PADDING_MOBILE)
    : (middlewareBoundaryPadding.bottomDesktop ??
      DROPDOWN_BOUNDARY_BOTTOM_PADDING_DESKTOP);

  const boundaryOptions = {
    boundary: document.querySelector('#root') ?? undefined,
    padding: {
      right:
        middlewareBoundaryPadding.right ?? DROPDOWN_BOUNDARY_HORIZONTAL_PADDING,
      left:
        middlewareBoundaryPadding.left ?? DROPDOWN_BOUNDARY_HORIZONTAL_PADDING,
      bottom: bottomAutoresizePadding,
    },
  };

  const { refs, floatingStyles, placement } = useFloating({
    placement: dropdownPlacement,
    middleware: [
      ...offsetMiddleware,
      flip({
        ...boundaryOptions,
      }),
      size({
        apply: ({ availableHeight, availableWidth, y: floatingY }) => {
          flushSync(() => {
            const maxHeightToApply =
              availableHeight < DROPDOWN_RESIZE_MIN_HEIGHT
                ? DROPDOWN_RESIZE_MIN_HEIGHT
                : availableHeight;

            const maxWidthToApply =
              availableWidth < DROPDOWN_RESIZE_MIN_WIDTH
                ? DROPDOWN_RESIZE_MIN_WIDTH
                : availableWidth;

            const instanceId = dropdownIdRef.current;

            store.set(
              dropdownMaxHeightComponentState.atomFamily({ instanceId }),
              maxHeightToApply,
            );
            store.set(
              dropdownMaxWidthComponentState.atomFamily({ instanceId }),
              maxWidthToApply,
            );
            store.set(
              dropdownYPositionComponentState.atomFamily({ instanceId }),
              floatingY,
            );
          });
        },
        ...boundaryOptions,
      }),
    ],
    whileElementsMounted: autoUpdate,
    strategy: 'fixed',
  });

  useLayoutEffect(() => {
    if (!isDefined(positionReference)) {
      return;
    }
    // Keep the original trigger for click-outside handling.
    const trigger = refs.domReference.current;
    refs.setPositionReference(positionReference);
    return () => refs.setPositionReference(trigger);
  }, [positionReference, refs]);

  const handleClickableComponentClick = useCallback(
    async (event: MouseEvent) => {
      if (disableClickForClickableComponent) {
        return;
      }
      event.stopPropagation();
      event.preventDefault();

      toggleDropdown({
        dropdownComponentInstanceIdFromProps: dropdownId,
        globalHotkeysConfig,
      });
    },
    [
      globalHotkeysConfig,
      toggleDropdown,
      dropdownId,
      disableClickForClickableComponent,
    ],
  );

  const hasInteractiveClickableComponent = clickableComponentRole === 'button';

  return (
    <DropdownComponentInstanceContext.Provider
      value={{ instanceId: dropdownId }}
    >
      {isDefined(clickableComponent) ? (
        <StyledClickableComponent
          ref={refs.setReference}
          onClick={handleClickableComponentClick}
          aria-controls={
            hasInteractiveClickableComponent
              ? `${dropdownId}-options`
              : undefined
          }
          aria-expanded={
            hasInteractiveClickableComponent ? isDropdownOpen : undefined
          }
          aria-haspopup={hasInteractiveClickableComponent || undefined}
          role={clickableComponentRole}
          width={clickableComponentWidth}
          isClickDisabled={disableClickForClickableComponent}
        >
          {clickableComponent}
        </StyledClickableComponent>
      ) : (
        <StyledDropdownFallbackAnchor ref={refs.setReference} />
      )}
      {isDropdownOpen && (
        <DropdownInternalContainer
          floatingStyles={floatingStyles}
          dropdownComponents={dropdownComponents}
          dropdownId={dropdownId}
          dropdownPlacement={placement}
          floatingUiRefs={refs}
          hotkey={hotkey}
          onClickOutside={onClickOutside}
          onHotkeyTriggered={onOpen}
          excludedClickOutsideIds={excludedClickOutsideIds}
          isDropdownInModal={isDropdownInModal}
        />
      )}
      <DropdownOnToggleEffect
        onDropdownClose={onClose}
        onDropdownOpen={onOpen}
      />
    </DropdownComponentInstanceContext.Provider>
  );
};
