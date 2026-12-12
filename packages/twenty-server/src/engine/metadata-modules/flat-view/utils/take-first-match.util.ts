// Consumes the first matching existing row so a declarative list updates rows in place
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
