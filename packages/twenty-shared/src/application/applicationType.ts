import { type HealthCheckLogicFunctionApplicationManifest } from '@/application/healthCheckLogicFunctionApplicationType';
import { type PermissionsApprovalLogicFunctionApplicationManifest } from '@/application/permissionsApprovalLogicFunctionApplicationType';
import { type PostInstallLogicFunctionApplicationManifest } from '@/application/postInstallLogicFunctionApplicationType';
import { type PreInstallLogicFunctionApplicationManifest } from '@/application/preInstallLogicFunctionApplicationType';
import { type SettingsFrontComponentApplicationManifest } from '@/application/settingsFrontComponentApplicationType';
import { type UninstallLogicFunctionApplicationManifest } from '@/application/uninstallLogicFunctionApplicationType';
import { type FrontComponentSharedDependenciesManifest } from '@/application/frontComponentSharedDependenciesManifestType';
import { type ApplicationCapability } from '@/application/applicationCapabilityType';
import { type IframeMediaPermission } from '@/types/IframeMediaPermission';
import { type ApplicationBilling } from './applicationBillingType';
import { type ApplicationCategory } from './applicationCategoryType';
import { type ApplicationVariables } from './applicationVariablesType';
import { type ServerVariables } from './server-variables.type';
import { type SyncableEntityOptions } from './syncableEntityOptionsType';

export type ApplicationManifest = SyncableEntityOptions & {
  defaultRoleUniversalIdentifier: string;
  displayName: string;
  description: string;
  requestedCapabilities?: ApplicationCapability[];
  requestedIframeMediaPermissions?: IframeMediaPermission[];
  allowedOutboundHosts?: string[];
  applicationVariables?: ApplicationVariables;
  billing?: ApplicationBilling;
  serverVariables?: ServerVariables;
  author?: string;
  category?: ApplicationCategory;
  /**
   * @deprecated Use `logo` instead.
   */
  logoUrl?: string;
  logo?: string;
  /**
   * @deprecated Use `galleryImages` instead.
   */
  screenshots?: string[];
  galleryImages?: string[];
  aboutDescription?: string;
  websiteUrl?: string;
  termsUrl?: string;
  emailSupport?: string;
  issueReportUrl?: string;
  postInstallLogicFunction?: PostInstallLogicFunctionApplicationManifest;
  preInstallLogicFunction?: PreInstallLogicFunctionApplicationManifest;
  uninstallLogicFunction?: UninstallLogicFunctionApplicationManifest;
  permissionsApprovalLogicFunction?: PermissionsApprovalLogicFunctionApplicationManifest;
  healthCheckLogicFunction?: HealthCheckLogicFunctionApplicationManifest;
  settingsFrontComponent?: SettingsFrontComponentApplicationManifest;
  frontComponentSharedDependencies?: FrontComponentSharedDependenciesManifest;
  // Packages installed next to logic functions at run time. Left out, every dependency is installed.
  logicFunctionExternalDependencies?: string[];
  /**
   * @deprecated Use `defineSettingsFrontComponent()` (exposed on the manifest
   * as `settingsFrontComponent`) instead. This property is ignored.
   */
  settingsCustomTabFrontComponentUniversalIdentifier?: string;
  packageJsonChecksum: string;
  yarnLockChecksum: string | null;
  requiredServerVersionRange?: string | null;
};
