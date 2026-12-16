type ViewGroupKey = {
  viewUniversalIdentifier: string;
  fieldValue: string;
};

export const isSameViewGroup = (
  viewGroup: ViewGroupKey,
  otherViewGroup: ViewGroupKey,
): boolean =>
  viewGroup.viewUniversalIdentifier ===
    otherViewGroup.viewUniversalIdentifier &&
  viewGroup.fieldValue === otherViewGroup.fieldValue;
