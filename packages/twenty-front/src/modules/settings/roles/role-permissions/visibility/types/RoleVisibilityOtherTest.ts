export type RoleVisibilityOtherTest =
  | { type: 'device' }
  | { type: 'workspaceMember' }
  | { type: 'recordField'; fieldUniversalIdentifier: string }
  | { type: 'other' };
