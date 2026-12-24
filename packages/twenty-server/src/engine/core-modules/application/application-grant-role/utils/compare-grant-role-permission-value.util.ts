// A declared value overrides its role-wide value, so a pending role-wide value already reports an undeclared one
export const compareGrantRolePermissionValue = ({
  requestedValue,
  requestedRoleValue,
  grantEffectiveValue,
  isOwnedByApplication,
  isRoleValuePending,
  roleValueWithoutPending,
}: {
  requestedValue: boolean | null;
  requestedRoleValue: boolean;
  grantEffectiveValue: boolean;
  isOwnedByApplication: boolean;
  isRoleValuePending: boolean;
  roleValueWithoutPending: boolean;
}): { isPending: boolean; valueWithoutPending: boolean | null } => {
  const requestedEffectiveValue = requestedValue ?? requestedRoleValue;

  const exceedsGrant =
    !isOwnedByApplication && requestedEffectiveValue && !grantEffectiveValue;

  const isCoveredByPendingRoleValue =
    requestedValue === null && isRoleValuePending;

  const canKeepRequestedValue =
    !exceedsGrant && (requestedValue !== null || !isRoleValuePending);

  const effectiveValueWithoutPending = requestedEffectiveValue && !exceedsGrant;

  return {
    isPending: exceedsGrant && !isCoveredByPendingRoleValue,
    valueWithoutPending: canKeepRequestedValue
      ? requestedValue
      : effectiveValueWithoutPending === roleValueWithoutPending
        ? null
        : effectiveValueWithoutPending,
  };
};
