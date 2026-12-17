// Each row matches once, so repeated entries update distinct rows
export const takeFirstMatch = <TFlatEntity>({
  candidates,
  isMatch,
}: {
  candidates: TFlatEntity[];
  isMatch: (candidate: TFlatEntity) => boolean;
}): TFlatEntity | undefined => {
  const index = candidates.findIndex(isMatch);

  return index === -1 ? undefined : candidates.splice(index, 1)[0];
};
