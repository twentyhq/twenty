import { type useRender } from '@base-ui/react/use-render';
import { type ReactNode } from 'react';

import { type TooltipSide } from '@ui/primitives/surfaces/Tooltip/types/TooltipSide';
import { type TextTypographyProps } from '@ui/primitives/typography/Text/internal/TextTypographyProps';
import { type TextTruncationProps } from '@ui/primitives/typography/Text/internal/TextTruncationProps';

export type OverflowingTextWithTooltipProps = Omit<
  useRender.ComponentProps<'div'>,
  'children' | 'color'
> &
  TextTypographyProps &
  TextTruncationProps & {
    isTooltipMultiline?: boolean;
    tooltipDelay?: number;
    tooltipPlace?: TooltipSide;
    alwaysShowTooltip?: boolean;
    isFocusable?: boolean;
  } & (
    | {
        text: string | null | undefined;
        tooltipContent?: ReactNode;
      }
    | {
        text: Exclude<ReactNode, string | null | undefined>;
        tooltipContent: NonNullable<ReactNode>;
      }
  );
