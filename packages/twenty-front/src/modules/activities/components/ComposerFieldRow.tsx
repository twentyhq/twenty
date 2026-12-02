import { styled } from '@linaria/react';
import {
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
  useRef,
} from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { FormFieldRow } from 'twenty-ui/components/input';

const NESTED_CONTROL_SELECTOR = doNotTranslate(
  'input, textarea, button, a[href], [role="button"]',
);

const TEXT_ENTRY_SELECTOR = doNotTranslate(
  'input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not(:disabled), textarea:not(:disabled), [contenteditable="true"]',
);

const StyledChildren = styled.div`
  display: contents;
`;

type ComposerFieldRowProps = {
  label: string;
  children: ReactNode;
  trailing?: ReactNode;
  hasDivider?: boolean;
  onClick?: MouseEventHandler<HTMLDivElement>;
};

export const ComposerFieldRow = ({
  label,
  children,
  trailing,
  hasDivider,
  onClick,
}: ComposerFieldRowProps) => {
  const childrenRef = useRef<HTMLDivElement>(null);

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const row = event.currentTarget;
    const nestedControl = event.target.closest(NESTED_CONTROL_SELECTOR);
    const isFromPortaledContent = !row.contains(event.target);
    const isOnNestedControl =
      isDefined(nestedControl) && row.contains(nestedControl);

    if (isFromPortaledContent || isOnNestedControl) {
      return;
    }

    onClick?.(event);
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !(event.target instanceof Element)) {
      return;
    }

    const isOnRowChrome =
      event.currentTarget.contains(event.target) &&
      !childrenRef.current?.contains(event.target) &&
      !isDefined(event.target.closest(NESTED_CONTROL_SELECTOR));

    if (!isOnRowChrome) {
      return;
    }

    const textEntry =
      childrenRef.current?.querySelector<HTMLElement>(TEXT_ENTRY_SELECTOR);

    if (!isDefined(textEntry)) {
      return;
    }

    event.preventDefault();
    textEntry.focus();
  };

  return (
    <FormFieldRow
      label={label}
      aria-label={label}
      hasDivider={hasDivider}
      isHoverable={isDefined(onClick)}
      onClick={isDefined(onClick) ? handleClick : undefined}
      onMouseDown={isDefined(onClick) ? undefined : handleMouseDown}
      trailing={trailing}
      trailingProps={{ onClick: (event) => event.stopPropagation() }}
    >
      <StyledChildren ref={childrenRef}>{children}</StyledChildren>
    </FormFieldRow>
  );
};
