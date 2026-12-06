import { useRender } from '@base-ui/react/use-render';
import { isBoolean } from '@sniptt/guards';
import { clsx } from 'clsx';

import { IconCheck, IconX } from '@ui/icon';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

import styles from './BooleanValue.module.scss';
import { type BooleanValueProps } from './types/BooleanValueProps';

const ICON_SIZE = 14;

export const BooleanValue = ({
  value,
  trueLabel = doNotTranslate('True'),
  falseLabel = doNotTranslate('False'),
  render,
  ref,
  className,
  ...props
}: BooleanValueProps) =>
  useRender({
    defaultTagName: 'span',
    render,
    ref,
    props: {
      ...props,
      className: clsx(styles.booleanValue, className),
      children: isBoolean(value) ? (
        <>
          {value ? (
            <IconCheck size={ICON_SIZE} aria-hidden="true" />
          ) : (
            <IconX size={ICON_SIZE} aria-hidden="true" />
          )}
          <span>{value ? trueLabel : falseLabel}</span>
        </>
      ) : null,
    },
  });
