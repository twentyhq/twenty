import { type ComponentProps } from 'react';

import { type ApprovalCard } from '../src/components/feedback/ApprovalCard/ApprovalCard';

export const APPROVAL_CARD_PROP_DESCRIPTIONS = {
  title:
    'What the card asks about. It stays on one line and is cut with an ellipsis when it is long, and can hold other nodes, such as a record chip. Leave it and icon empty for a card without a header.',
  icon: 'Optional decorative icon node shown before the title.',
  contentVariant:
    "How much inner spacing the content gets on the card's primary background: 'boxed' the regular spacing, 'list' a tight spacing for lists that draw their own rows, 'plain' a small spacing for content that brings its own layout. Defaults to 'boxed'.",
  hint: 'Optional node at the start of the footer, such as supporting text or the outcome of a decision.',
  actions:
    'Footer controls that answer the request, usually small Buttons with the primary action last. Omit them and hint for a card without a footer.',
  children: 'What the person reviews or fills in before answering.',
  className: 'Additional class names merged onto the root.',
  style: 'Inline styles forwarded to the root.',
  ref: 'Ref to the root div, or the element supplied through render.',
  render: 'Element or callback composition for the root.',
} satisfies Partial<Record<keyof ComponentProps<typeof ApprovalCard>, string>>;

export const APPROVAL_CARD_PART_PROP_DESCRIPTIONS = {
  HeightLimit: {
    maxHeight:
      'CSS length that caps the height of every card inside. A taller card scrolls its content while its header and footer stay in place.',
    children: 'The cards to cap. They do not have to be direct children.',
  } satisfies Record<
    keyof ComponentProps<typeof ApprovalCard.HeightLimit>,
    string
  >,
  HeaderDrag: {
    onPointerDown:
      'Called when a pointer goes down on the header of a card inside, outside its buttons, links and fields. Start the drag from here.',
    isGrabbed:
      'Highlights the headers while the drag holds their card. Defaults to false.',
    disabled:
      'Keeps the headers static, for example when there is nothing to drag to. Defaults to false.',
    children:
      'The cards whose headers become drag handles. They do not have to be direct children.',
  } satisfies Record<
    keyof ComponentProps<typeof ApprovalCard.HeaderDrag>,
    string
  >,
};
