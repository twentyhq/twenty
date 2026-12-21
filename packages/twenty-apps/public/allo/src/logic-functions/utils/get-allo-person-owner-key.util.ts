export const getAlloPersonOwnerKey = ({
  connectedAccountId,
  alloPersonId,
}: {
  connectedAccountId: string;
  alloPersonId: string;
}): string => `allo-person-owner:${connectedAccountId}:${alloPersonId}`;
