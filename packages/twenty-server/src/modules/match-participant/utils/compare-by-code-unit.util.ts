// Code-unit order, which for the lowercase uuids PostgreSQL returns is also its uuid order
export const compareByCodeUnit = (first: string, second: string): number => {
  if (first === second) {
    return 0;
  }

  return first < second ? -1 : 1;
};
