import { type FrontComponentManifest } from 'twenty-shared/application';

export type FrontComponentType = { name: string };

export type FrontComponentConfig = Omit<
  FrontComponentManifest,
  | 'sourceComponentPath'
  | 'builtComponentPath'
  | 'builtComponentChecksum'
  | 'componentName'
  | 'usesSdkClient'
  | 'usesToolCallApproval'
  | 'usesApprovalCard'
> & {
  component: FrontComponentType;
};
