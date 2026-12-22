export const getNumberedViewName = ({
  viewName,
  existingViewNames,
}: {
  viewName: string;
  existingViewNames: string[];
}) => {
  let viewNumber = 2;

  while (existingViewNames.includes(`${viewName} ${viewNumber}`)) {
    viewNumber++;
  }

  return `${viewName} ${viewNumber}`;
};
