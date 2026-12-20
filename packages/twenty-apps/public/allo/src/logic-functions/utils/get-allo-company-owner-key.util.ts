export const getAlloCompanyOwnerKey = ({
  connectedAccountId,
  alloCompanyId,
}: {
  connectedAccountId: string;
  alloCompanyId: string;
}): string => `allo-company-owner:${connectedAccountId}:${alloCompanyId}`;
