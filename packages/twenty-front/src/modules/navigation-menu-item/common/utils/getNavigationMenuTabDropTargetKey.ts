export const getNavigationMenuTabDropTargetKey = ({
  droppableId,
  index,
}: {
  droppableId: string;
  index: number;
}) => `${droppableId}:${index}`;
