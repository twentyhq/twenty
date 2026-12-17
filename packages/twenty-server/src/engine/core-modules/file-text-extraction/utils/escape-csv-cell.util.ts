export const escapeCsvCell = (cell: string | undefined): string => {
  const cellText = cell ?? '';

  return /[",\n\r]/.test(cellText)
    ? `"${cellText.replace(/"/g, '""')}"`
    : cellText;
};
