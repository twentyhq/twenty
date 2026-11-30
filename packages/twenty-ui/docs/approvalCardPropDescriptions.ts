import { type ComponentProps } from 'react';

import { type ApprovalCard } from '../src/components/feedback/ApprovalCard/ApprovalCard';

export const APPROVAL_CARD_PROP_DESCRIPTIONS = {
  title: 'Name of the action waiting for a decision, truncated on one line.',
  icon: 'Optional decorative icon node shown before the title.',
  hint: 'Optional supporting text shown at the start of the footer.',
  actions:
    'Footer controls that answer the request, usually small Buttons with the primary action last.',
  contentVariant:
    'Content container: boxed (white box with a border) or plain. Defaults to boxed.',
  children: 'What the person reviews before deciding.',
  className: 'Additional class names merged onto the root.',
  style: 'Inline styles forwarded to the root.',
  ref: 'Ref to the root div, or the element supplied through render.',
  render: 'Element or callback composition for the root.',
} satisfies Partial<Record<keyof ComponentProps<typeof ApprovalCard>, string>>;
