// Levenshtein edit distance
export const getEditDistance = (source: string, target: string): number => {
  let previousRow = Array.from(
    { length: target.length + 1 },
    (_, columnIndex) => columnIndex,
  );

  for (let rowIndex = 1; rowIndex <= source.length; rowIndex++) {
    const currentRow = [rowIndex];

    for (let columnIndex = 1; columnIndex <= target.length; columnIndex++) {
      const substitutionCost =
        source[rowIndex - 1] === target[columnIndex - 1] ? 0 : 1;

      currentRow.push(
        Math.min(
          previousRow[columnIndex]! + 1,
          currentRow[columnIndex - 1]! + 1,
          previousRow[columnIndex - 1]! + substitutionCost,
        ),
      );
    }

    previousRow = currentRow;
  }

  return previousRow[target.length]!;
};
