import { type ApplicationConfig } from '@/sdk/define/application/application-config';
import { type WORKSPACE_APPLICATION_UNSUPPORTED_PROPERTIES } from '@/sdk/define/application/workspace-application-unsupported-properties.constant';

export type WorkspaceApplicationConfig = Omit<
  ApplicationConfig,
  (typeof WORKSPACE_APPLICATION_UNSUPPORTED_PROPERTIES)[number]
>;
