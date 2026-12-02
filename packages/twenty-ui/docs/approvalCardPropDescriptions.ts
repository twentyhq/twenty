import { type ComponentProps } from 'react';

import { type ApprovalCard } from '../src/components/feedback/ApprovalCard/ApprovalCard';

export const APPROVAL_CARD_PROP_DESCRIPTIONS = {
  title:
    'What the card asks about. It wraps when it is long and can hold other nodes, such as a record chip. Leave it and icon empty for a card without a header.',
  icon: 'Optional decorative icon node shown before the title.',
  contentVariant:
    "How the content is framed: 'boxed' is a bordered box on the primary background with inner spacing, 'boxedFlush' the same box without inner spacing for lists that draw their own rows, 'plain' no box. Defaults to 'boxed'.",
  hint: 'Optional node at the start of the footer, such as supporting text, the outcome of a decision or a pager.',
  actions:
    'Footer controls that answer the request, usually small Buttons with the primary action last. Omit them and hint for a card without a footer.',
  children: 'What the person reviews or fills in before answering.',
  className: 'Additional class names merged onto the root.',
  style: 'Inline styles forwarded to the root.',
  ref: 'Ref to the root div, or the element supplied through render.',
  render: 'Element or callback composition for the root.',
} satisfies Partial<Record<keyof ComponentProps<typeof ApprovalCard>, string>>;
