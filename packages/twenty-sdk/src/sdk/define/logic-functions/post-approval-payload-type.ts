export type PostApprovalPayload = {
  approvedVersion: string;
};

export type PostApprovalHandler = (
  payload: PostApprovalPayload,
) => any | Promise<any>;
