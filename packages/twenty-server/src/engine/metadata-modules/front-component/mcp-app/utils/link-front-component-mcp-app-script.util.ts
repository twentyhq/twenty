import { build, type Plugin } from 'esbuild';
import { FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-boot-config-element-id.constant';
import FRONT_COMPONENT_MCP_APP_RUNTIME from 'src/engine/metadata-modules/front-component/mcp-app/constants/generated/front-component-mcp-app-runtime.json';
import { type FrontComponentMcpAppScriptModules } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-script-modules.type';

const MODULE_NAMESPACE = 'front-component-mcp-app';
const ENTRY_SPECIFIER = 'twenty:front-component-mcp-app-entry';
const RUNTIME_SPECIFIER = 'twenty:front-component-mcp-app-runtime';
const FRONT_COMPONENT_SPECIFIER = 'twenty:front-component';

// The component and the SDK client read process.env as they evaluate, so they load once the session set it
const ENTRY_SOURCE = `
import { bootFrontComponentMcpApp } from '${RUNTIME_SPECIFIER}';

bootFrontComponentMcpApp({
  bootConfig: JSON.parse(
    document.getElementById('${FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID}').textContent,
  ),
  renderFrontComponent: async (container) => {
    const { default: renderFrontComponent } = await import('${FRONT_COMPONENT_SPECIFIER}');

    await renderFrontComponent(container);
  },
});
`;

const buildModuleSourceBySpecifier = ({
  frontComponent,
  sharedDependencies,
  sdkClient,
}: FrontComponentMcpAppScriptModules): Map<string, string> =>
  new Map([
    [ENTRY_SPECIFIER, ENTRY_SOURCE],
    [RUNTIME_SPECIFIER, FRONT_COMPONENT_MCP_APP_RUNTIME.source],
    [FRONT_COMPONENT_SPECIFIER, frontComponent],
    ...(isDefined(sharedDependencies)
      ? [
          [
            FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER,
            sharedDependencies,
          ] as const,
        ]
      : []),
    ...(isDefined(sdkClient)
      ? [
          ['twenty-client-sdk/core', sdkClient.core] as const,
          ['twenty-client-sdk/metadata', sdkClient.metadata] as const,
        ]
      : []),
  ]);

const buildModuleResolverPlugin = (
  moduleSourceBySpecifier: Map<string, string>,
): Plugin => ({
  name: MODULE_NAMESPACE,
  setup: (pluginBuild) => {
    pluginBuild.onResolve({ filter: /.*/ }, ({ path }) =>
      moduleSourceBySpecifier.has(path)
        ? { path, namespace: MODULE_NAMESPACE }
        : {
            errors: [
              { text: `"${path}" cannot be imported by a front component` },
            ],
          },
    );
    pluginBuild.onLoad(
      { filter: /.*/, namespace: MODULE_NAMESPACE },
      ({ path }) => ({
        contents: moduleSourceBySpecifier.get(path),
        loader: 'js',
      }),
    );
  },
});

// MCP App hosts forbid blob: and remote scripts, so the worker's import rewriting becomes a link step
export const linkFrontComponentMcpAppScript = async (
  modules: FrontComponentMcpAppScriptModules,
): Promise<string> => {
  const result = await build({
    entryPoints: [ENTRY_SPECIFIER],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    minify: true,
    legalComments: 'none',
    logLevel: 'silent',
    plugins: [buildModuleResolverPlugin(buildModuleSourceBySpecifier(modules))],
  });

  return result.outputFiles[0].text;
};
