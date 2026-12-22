import { type ComponentProps, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';

import { DropdownClickOutsideListenerExclusion } from '@/ui/layout/dropdown/components/DropdownClickOutsideListenerExclusion';
import { ParentClickOutsideIdContext } from '@/ui/utilities/pointer-event/contexts/ParentClickOutsideIdContext';

type DropdownContentProps = Pick<
  ComponentProps<typeof Dropdown.Content>,
  | 'children'
  | 'side'
  | 'align'
  | 'sideOffset'
  | 'alignOffset'
  | 'anchor'
  | 'collisionPadding'
  | 'width'
  | 'onKeyDown'
  | 'onClick'
  | 'initialFocus'
  | 'finalFocus'
  | 'aria-label'
  | 'ref'
> & {
  zoom?: number;
};

export const DropdownContent = ({
  children,
  side,
  align,
  sideOffset,
  alignOffset,
  anchor,
  collisionPadding,
  width,
  zoom,
  onKeyDown,
  onClick,
  initialFocus,
  finalFocus,
  'aria-label': ariaLabel,
  ref,
}: DropdownContentProps) => {
  const parentClickOutsideId = useContext(ParentClickOutsideIdContext);

  return (
    <Dropdown.Content
      ref={ref}
      data-click-outside-id={parentClickOutsideId}
      side={side}
      align={align}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      anchor={anchor}
      collisionPadding={collisionPadding}
      width={width}
      style={isDefined(zoom) ? { zoom } : undefined}
      onKeyDown={onKeyDown}
      onClick={onClick}
      initialFocus={initialFocus}
      finalFocus={finalFocus}
      aria-label={ariaLabel}
    >
      <DropdownClickOutsideListenerExclusion>
        {children}
      </DropdownClickOutsideListenerExclusion>
    </Dropdown.Content>
  );
};
