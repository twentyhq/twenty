export type PostPermissionsApprovalPayload = {
  approvedVersion: string;
};

export type PostPermissionsApprovalHandler = (
  payload: PostPermissionsApprovalPayload,
) => any | Promise<any>;
