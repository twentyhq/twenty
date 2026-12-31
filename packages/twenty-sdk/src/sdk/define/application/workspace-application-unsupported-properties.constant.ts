import { type ApplicationConfig } from '@/sdk/define/application/application-config';

export const WORKSPACE_APPLICATION_UNSUPPORTED_PROPERTIES = [
  'universalIdentifier',
  'author',
  'billing',
  'categories',
  'category',
  'defaultRoleUniversalIdentifier',
  'emailSupport',
  'frontComponentSharedDependencies',
  'galleryImages',
  'healthCheckLogicFunction',
  'issueReportUrl',
  'logoUrl',
  'screenshots',
  'settingsCustomTabFrontComponentUniversalIdentifier',
  'termsUrl',
  'uninstallLogicFunction',
  'websiteUrl',
] as const satisfies (keyof ApplicationConfig)[];
