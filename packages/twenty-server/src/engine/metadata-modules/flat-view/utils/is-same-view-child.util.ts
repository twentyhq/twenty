type ViewChildKey = {
  id: string;
  viewUniversalIdentifier: string;
};

export const isSameViewChild = (
  viewChild: ViewChildKey,
  otherViewChild: ViewChildKey,
): boolean =>
  viewChild.id === otherViewChild.id &&
  viewChild.viewUniversalIdentifier === otherViewChild.viewUniversalIdentifier;
