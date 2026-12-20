export const getAlloCompanyIdKey = ({
  connectedAccountId,
  companyId,
}: {
  connectedAccountId: string;
  companyId: string;
}): string => `allo-company-id:${connectedAccountId}:${companyId}`;
