export const haveSameValues = <TValue>(
  arrayA: readonly TValue[],
  arrayB: readonly TValue[],
): boolean => {
  const valuesA = new Set(arrayA);
  const valuesB = new Set(arrayB);

  return (
    valuesA.size === valuesB.size &&
    [...valuesA].every((value) => valuesB.has(value))
  );
};
