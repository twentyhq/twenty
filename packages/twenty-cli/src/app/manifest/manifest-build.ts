import { fromObjectConfigToObjectManifest } from '@/app/manifest/utils/from-object-config-to-object-manifest';
import { fromLogicFunctionConfigToLogicFunctionManifest } from '@/app/manifest/utils/from-logic-function-config-to-logic-function-manifest';
import { fromFrontComponentConfigToFrontComponentManifest } from '@/app/manifest/utils/from-front-component-config-to-front-component-manifest';
import { listApplicationSourceFiles } from '@/app/source/list-application-source-files';
import { type EntityFilePaths } from '@/app/manifest/types/entity-file-paths.type';
import {
  extractDefineEntity,
  DEFINE_ENTITY_KEYS,
  type ManifestEntityKey,
  type TargetFunction,
} from '@/app/source/extract-define-entity';
import {
  bundleDefinitions,
  extractManifestFromFile,
} from '@/app/source/extract-manifest-from-file';
import { addMissingFieldOptionIds } from '@/app/manifest/utils/add-missing-field-option-ids';
import { fromRoleConfigToRoleManifest } from '@/app/manifest/utils/from-role-config-to-role-manifest';
import { extractFrontComponentSharedDependencies } from '@/app/manifest/utils/extract-front-component-shared-dependencies';
import { validateConditionalAvailabilityUsage } from '@/app/manifest/utils/validate-conditional-availability-usage';
import { validateAgentRolesWithinApplicationRole } from '@/app/manifest/utils/validate-agent-roles-within-application-role';
import { resolveAppSystemPermissionFlag } from '@/app/project/resolve-app-system-permission-flag';
import { validateViewFilterOperands } from '@/app/manifest/utils/validate-view-filter-operands';
import { getEngineVersionRange } from '@/app/manifest/get-engine-version-range';
import { type ApplicationConfig } from '@/app/manifest/types/application-config.type';
import { type LogicFunctionConfig } from '@/app/manifest/types/logic-function-config.type';
import { type FrontComponentConfig } from '@/app/manifest/types/front-component-config.type';
import { type PostInstallLogicFunctionConfig } from '@/app/manifest/types/post-install-logic-function-config.type';
import { type PreInstallLogicFunctionConfig } from '@/app/manifest/types/pre-install-logic-function-config.type';
import { type ObjectConfig } from '@/app/manifest/types/object-config.type';
import { type RoleConfig } from '@/app/manifest/types/role-config.type';
import { readFile } from 'node:fs/promises';
import { basename, extname, join, relative } from 'path';
import { glob } from 'tinyglobby';
import {
  type ApplicationManifest,
  ASSETS_DIR,
  type ConnectionProviderManifest,
  type McpServerManifest,
  type MessagingProviderManifest,
  type FieldManifest,
  type Manifest,
  type HealthCheckLogicFunctionApplicationManifest,
  withDeprecatedConnectionProviderReferences,
  withDeprecatedMcpServerReferences,
  withDeprecatedMessagingProviderReferences,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

type SourceFile = {
  filePath: string;
  fileContent: string;
  targetFunctionName: TargetFunction | undefined;
};

type ManifestEntities = Required<
  Omit<Manifest, 'application' | 'sourceFiles' | 'translations'>
>;

const SINGLE_APPLICATION_ENTITY_LABELS = {
  postInstallLogicFunction: 'post install logic function',
  preInstallLogicFunction: 'pre install logic function',
  uninstallLogicFunction: 'uninstall logic function',
  permissionsApprovalLogicFunction: 'permissions approval logic function',
  healthCheckLogicFunction: 'health check',
  settingsFrontComponent: 'settings front component',
} as const satisfies Partial<Record<keyof ApplicationManifest, string>>;

type SingleApplicationEntityKey = keyof typeof SINGLE_APPLICATION_ENTITY_LABELS;

type SingleApplicationEntities = Partial<
  Pick<ApplicationManifest, SingleApplicationEntityKey>
>;

const loadSources = async (appPath: string): Promise<SourceFile[]> => {
  const filePaths = await listApplicationSourceFiles(appPath);

  return Promise.all(
    filePaths.map(async (filePath) => {
      const fileContent = await readFile(filePath, 'utf-8');

      return {
        filePath,
        fileContent,
        targetFunctionName: extractDefineEntity({ fileContent, filePath }),
      };
    }),
  );
};

const loadAssets = async (appPath: string) => {
  const assetPaths = await glob([`${ASSETS_DIR}/**/*`], {
    cwd: appPath,
    absolute: true,
    onlyFiles: true,
  });

  return assetPaths.sort();
};

const loadReadme = async (appPath: string): Promise<string | undefined> => {
  try {
    const content = await readFile(join(appPath, 'README.md'), 'utf-8');

    return content.trim().length > 0 ? content : undefined;
  } catch {
    return undefined;
  }
};

export const buildManifest = async (
  appPath: string,
): Promise<{
  manifest: Manifest | null;
  filePaths: EntityFilePaths;
  errors: string[];
  warnings: string[];
}> => {
  const sourceFiles = await loadSources(appPath);
  const readmeContent = await loadReadme(appPath);
  const errors: string[] = [];
  const warnings: string[] = [];

  let applicationConfig: ApplicationConfig | undefined;
  const objectConfigs: ObjectConfig[] = [];
  const roleConfigs: RoleConfig[] = [];
  const applicationRoleUniversalIdentifiers: string[] = [];
  const singleApplicationEntities: SingleApplicationEntities = {};
  const repeatedSingleApplicationEntityKeys =
    new Set<SingleApplicationEntityKey>();
  const entities: ManifestEntities = {
    objects: [],
    fields: [],
    indexes: [],
    permissionFlags: [],
    roles: [],
    skills: [],
    agents: [],
    workflows: [],
    connectionProviders: [],
    messagingProviders: [],
    mcpServers: [],
    events: [],
    logicFunctions: [],
    frontComponents: [],
    publicAssets: [],
    views: [],
    viewFields: [],
    navigationMenuItems: [],
    pageLayouts: [],
    pageLayoutTabs: [],
    pageLayoutWidgets: [],
    commandMenuItems: [],
    timelineActivityTypes: [],
    settingsMenuItems: [],
    validationRules: [],
    relatedRecordPaths: [],
    inboxChannels: [],
  };
  const entityFilePaths: EntityFilePaths = {
    application: [],
    objects: [],
    fields: [],
    indexes: [],
    permissionFlags: [],
    roles: [],
    skills: [],
    agents: [],
    workflows: [],
    connectionProviders: [],
    messagingProviders: [],
    mcpServers: [],
    events: [],
    logicFunctions: [],
    frontComponents: [],
    publicAssets: [],
    views: [],
    viewFields: [],
    navigationMenuItems: [],
    pageLayouts: [],
    pageLayoutTabs: [],
    pageLayoutWidgets: [],
    commandMenuItems: [],
    timelineActivityTypes: [],
    settingsMenuItems: [],
    validationRules: [],
    relatedRecordPaths: [],
    inboxChannels: [],
  };

  const setSingleApplicationEntity = <TKey extends SingleApplicationEntityKey>(
    key: TKey,
    entity: SingleApplicationEntities[TKey],
  ) => {
    if (isDefined(singleApplicationEntities[key])) {
      repeatedSingleApplicationEntityKeys.add(key);
      return;
    }

    singleApplicationEntities[key] = entity;
  };

  const bundledDefinitions = await bundleDefinitions({
    appPath,
    filePaths: sourceFiles
      .filter(({ targetFunctionName }) => isDefined(targetFunctionName))
      .map(({ filePath }) => filePath),
  });

  for (const { filePath, fileContent, targetFunctionName } of sourceFiles) {
    const relativePath = relative(appPath, filePath);

    errors.push(
      ...validateConditionalAvailabilityUsage(fileContent, relativePath),
    );

    if (!isDefined(targetFunctionName)) {
      continue;
    }

    const extractConfig = async <TConfig>(): Promise<TConfig> => {
      const extract = await extractManifestFromFile<TConfig>({
        appPath,
        filePath,
        bundledDefinitions,
      });

      errors.push(...extract.errors);
      warnings.push(...(extract.warnings ?? []));

      return extract.config;
    };

    const entityKey: ManifestEntityKey = DEFINE_ENTITY_KEYS[targetFunctionName];

    entityFilePaths[entityKey].push(relativePath);

    switch (entityKey) {
      case 'application':
        applicationConfig = await extractConfig<ApplicationConfig>();
        break;
      case 'objects':
        objectConfigs.push(await extractConfig<ObjectConfig>());
        break;
      case 'fields':
        entities.fields.push(
          addMissingFieldOptionIds(await extractConfig<FieldManifest>()),
        );
        break;
      case 'roles': {
        const roleConfig = await extractConfig<RoleConfig>();

        roleConfigs.push(roleConfig);

        if (targetFunctionName === 'defineApplicationRole') {
          applicationRoleUniversalIdentifiers.push(
            roleConfig.universalIdentifier,
          );
        }

        break;
      }
      case 'connectionProviders':
        entities.connectionProviders.push(
          withDeprecatedConnectionProviderReferences(
            await extractConfig<ConnectionProviderManifest>(),
          ),
        );
        break;
      case 'messagingProviders':
        entities.messagingProviders.push(
          withDeprecatedMessagingProviderReferences(
            await extractConfig<MessagingProviderManifest>(),
          ),
        );
        break;
      case 'mcpServers':
        entities.mcpServers.push(
          withDeprecatedMcpServerReferences(
            await extractConfig<McpServerManifest>(),
          ),
        );
        break;
      case 'logicFunctions': {
        const config = await extractConfig<
          LogicFunctionConfig &
            Pick<
              HealthCheckLogicFunctionApplicationManifest,
              'runOnUserPreferences'
            >
        >();

        if (
          targetFunctionName === 'definePreInstallLogicFunction' &&
          isDefined(config.serverRouteTriggerSettings)
        ) {
          errors.push(
            `${relativePath}: pre-install logic functions cannot define serverRouteTriggerSettings.`,
          );
        }

        const { runOnUserPreferences, ...logicFunctionConfig } = config;
        const { universalIdentifier } = config;

        entities.logicFunctions.push(
          await fromLogicFunctionConfigToLogicFunctionManifest({
            logicFunctionConfig,
            sourceCode: fileContent,
            sourcePath: relativePath,
          }),
        );

        if (targetFunctionName === 'definePostInstallLogicFunction') {
          const postInstallHookConfig =
            config as PostInstallLogicFunctionConfig;

          setSingleApplicationEntity('postInstallLogicFunction', {
            universalIdentifier,
            shouldRunOnVersionUpgrade:
              postInstallHookConfig.shouldRunOnVersionUpgrade ?? false,
            shouldRunSynchronously:
              postInstallHookConfig.shouldRunSynchronously ?? false,
          });
        }

        if (targetFunctionName === 'definePreInstallLogicFunction') {
          const preInstallHookConfig = config as PreInstallLogicFunctionConfig;

          setSingleApplicationEntity('preInstallLogicFunction', {
            universalIdentifier,
            shouldRunOnVersionUpgrade:
              preInstallHookConfig.shouldRunOnVersionUpgrade ?? false,
          });
        }

        if (targetFunctionName === 'defineUninstallLogicFunction') {
          setSingleApplicationEntity('uninstallLogicFunction', {
            universalIdentifier,
          });
        }

        if (targetFunctionName === 'definePermissionsApprovalLogicFunction') {
          setSingleApplicationEntity('permissionsApprovalLogicFunction', {
            universalIdentifier,
          });
        }

        if (targetFunctionName === 'defineHealthCheck') {
          setSingleApplicationEntity('healthCheckLogicFunction', {
            universalIdentifier,
            ...(isDefined(runOnUserPreferences)
              ? { runOnUserPreferences }
              : {}),
          });
        }

        break;
      }
      case 'frontComponents': {
        const frontComponentConfig =
          await extractConfig<FrontComponentConfig>();

        entities.frontComponents.push(
          fromFrontComponentConfigToFrontComponentManifest({
            frontComponentConfig,
            sourcePath: relativePath,
          }),
        );

        if (targetFunctionName === 'defineSettingsFrontComponent') {
          setSingleApplicationEntity('settingsFrontComponent', {
            universalIdentifier: frontComponentConfig.universalIdentifier,
          });
        }

        break;
      }
      // The other definitions are written to the manifest as they are
      default: {
        const definedEntities: object[] = entities[entityKey];

        definedEntities.push(await extractConfig<object>());
      }
    }
  }

  for (const assetFile of await loadAssets(appPath)) {
    const relativePath = relative(appPath, assetFile);
    entities.publicAssets.push({
      filePath: relativePath,
      fileName: basename(assetFile),
      fileType: extname(assetFile).replace(/^\./, ''),
      checksum: null,
    });
    entityFilePaths.publicAssets.push(relativePath);
  }

  if (!applicationConfig) {
    errors.push(
      'Cannot build application, please export default defineApplication() to define an application',
    );
  } else {
    const applicationUniversalIdentifier =
      applicationConfig.universalIdentifier;

    for (const objectConfig of objectConfigs) {
      const { objectManifest, errors: objectErrors } =
        fromObjectConfigToObjectManifest({
          objectConfig,
          applicationUniversalIdentifier,
        });

      errors.push(...objectErrors);

      if (isDefined(objectManifest)) {
        entities.objects.push(objectManifest);
      }
    }

    entities.roles.push(
      ...roleConfigs.map((roleConfig) =>
        fromRoleConfigToRoleManifest({
          roleConfig,
          applicationUniversalIdentifier,
        }),
      ),
    );
  }

  for (const [key, label] of Object.entries(SINGLE_APPLICATION_ENTITY_LABELS)) {
    if (
      repeatedSingleApplicationEntityKeys.has(key as SingleApplicationEntityKey)
    ) {
      errors.push(`Only one ${label} is allowed per application`);
    }
  }

  if (applicationRoleUniversalIdentifiers.length > 1) {
    errors.push('Only one defineApplicationRole is allowed per application');
  }

  const { sharedDependencies, errors: sharedDependenciesErrors } =
    await extractFrontComponentSharedDependencies(appPath);

  errors.push(...sharedDependenciesErrors);

  const defaultRoleUniversalIdentifier =
    applicationConfig?.defaultRoleUniversalIdentifier ??
    (applicationRoleUniversalIdentifiers.length === 1
      ? applicationRoleUniversalIdentifiers[0]
      : undefined);

  if (applicationConfig && !defaultRoleUniversalIdentifier) {
    errors.push(
      'Application must declare a default role: either pass `defaultRoleUniversalIdentifier` to defineApplication() or mark a role file with defineApplicationRole()',
    );
  }

  const { objects, fields, views, agents, roles, permissionFlags } = entities;

  errors.push(...validateViewFilterOperands({ views, objects, fields }));

  if (!applicationConfig || !defaultRoleUniversalIdentifier) {
    return { manifest: null, filePaths: entityFilePaths, errors, warnings };
  }

  errors.push(
    ...validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: applicationConfig.universalIdentifier,
      agents,
      roles,
      objects,
      permissionFlags,
      defaultRoleUniversalIdentifier,
      systemPermissionFlag: resolveAppSystemPermissionFlag(appPath),
    }),
  );

  const {
    logoUrl: _logoUrl,
    screenshots: _screenshots,
    ...applicationConfigRest
  } = applicationConfig;

  // A fixed key order keeps the manifest hash independent of source file names
  const orderedSingleApplicationEntities: SingleApplicationEntities =
    Object.fromEntries(
      Object.keys(SINGLE_APPLICATION_ENTITY_LABELS)
        .filter((key) => key in singleApplicationEntities)
        .map((key) => [
          key,
          singleApplicationEntities[key as SingleApplicationEntityKey],
        ]),
    );

  const application: ApplicationManifest = {
    ...applicationConfigRest,
    logo: applicationConfig.logo,
    galleryImages: applicationConfig.galleryImages ?? [],
    defaultRoleUniversalIdentifier,
    aboutDescription: readmeContent,
    yarnLockChecksum: null,
    packageJsonChecksum: '',
    requiredServerVersionRange: getEngineVersionRange(appPath),
    ...orderedSingleApplicationEntities,
    ...(isDefined(sharedDependencies)
      ? { frontComponentSharedDependencies: sharedDependencies }
      : {}),
  };

  const { publicAssets, ...identifiedEntities } = entities;

  publicAssets.sort((a, b) => a.filePath.localeCompare(b.filePath));

  for (const definedEntities of Object.values<
    { universalIdentifier: string }[]
  >(identifiedEntities)) {
    definedEntities.sort((a, b) =>
      a.universalIdentifier.localeCompare(b.universalIdentifier),
    );
  }

  return {
    manifest: { application, ...entities },
    filePaths: entityFilePaths,
    errors,
    warnings,
  };
};
