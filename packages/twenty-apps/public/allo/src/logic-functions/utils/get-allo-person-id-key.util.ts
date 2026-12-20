export const getAlloPersonIdKey = ({
  connectedAccountId,
  personId,
}: {
  connectedAccountId: string;
  personId: string;
}): string => `allo-person-id:${connectedAccountId}:${personId}`;
