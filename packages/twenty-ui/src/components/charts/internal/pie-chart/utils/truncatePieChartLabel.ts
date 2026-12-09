type TruncatePieChartLabelParams = {
  label: string;
  labelWidth: number;
  maxLabelWidth: number;
};

export const truncatePieChartLabel = ({
  label,
  labelWidth,
  maxLabelWidth,
}: TruncatePieChartLabelParams): string => {
  if (labelWidth <= maxLabelWidth) {
    return label;
  }

  // Characters are assumed equally wide; one is given up for the ellipsis.
  const keptCharacterCount =
    Math.floor((label.length * maxLabelWidth) / labelWidth) - 1;

  return keptCharacterCount > 0
    ? `${label.slice(0, keptCharacterCount).trimEnd()}…`
    : '…';
};
