export const getCodePositionAtOffset = ({
  code,
  offset,
}: {
  code: string;
  offset: number;
}) => {
  const codeBeforeOffset = code.slice(0, offset);

  return {
    lineNumber: codeBeforeOffset.split('\n').length,
    column: offset - codeBeforeOffset.lastIndexOf('\n'),
  };
};
