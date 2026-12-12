import { type FrontComponentManifest } from 'twenty-shared/application';

export type FrontComponentType = React.ComponentType<any>;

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
