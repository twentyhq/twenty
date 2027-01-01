export const getAiChatApprovalBackCardCount = ({
  activeIndex,
  cards,
}: {
  activeIndex: number;
  cards: readonly { status: string }[];
}) =>
  cards.filter(
    (card, index) => index !== activeIndex && card.status === 'pending',
  ).length;
