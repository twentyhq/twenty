import { FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER } from 'twenty-shared/application';

import { linkFrontComponentMcpAppScript } from 'src/engine/metadata-modules/front-component/mcp-app/utils/link-front-component-mcp-app-script.util';

const RUNTIME =
  'export const bootFrontComponentMcpApp = ({ renderFrontComponent }) => renderFrontComponent("RUNTIME_MARKER");';

describe('linkFrontComponentMcpAppScript', () => {
  it('should link the component with its shared dependencies and SDK client', async () => {
    const script = await linkFrontComponentMcpAppScript({
      runtime: RUNTIME,
      frontComponent: `
        import { CoreApiClient } from 'twenty-client-sdk/core';
        import { MetadataApiClient } from 'twenty-client-sdk/metadata';
        import { chart } from '${FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER}';
        export default () => [CoreApiClient, MetadataApiClient, chart];
      `,
      sharedDependencies: 'export const chart = "SHARED_DEPENDENCY_MARKER";',
      sdkClient: {
        core: 'export class CoreApiClient { marker = "CORE_CLIENT_MARKER"; }',
        metadata:
          'export class MetadataApiClient { marker = "METADATA_CLIENT_MARKER"; }',
      },
    });

    expect(script).toContain('SHARED_DEPENDENCY_MARKER');
    expect(script).toContain('CORE_CLIENT_MARKER');
    expect(script).toContain('METADATA_CLIENT_MARKER');
    expect(script).toContain('RUNTIME_MARKER');
    expect(script).toContain('twenty-front-component-mcp-app-boot-config');
    expect(script).not.toContain('twenty-client-sdk/');
    expect(script).not.toContain(
      FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER,
    );
  });

  it('should refuse an import the component has no module for', async () => {
    await expect(
      linkFrontComponentMcpAppScript({
        runtime: RUNTIME,
        frontComponent: `
          import { CoreApiClient } from 'twenty-client-sdk/core';
          export default () => CoreApiClient;
        `,
        sharedDependencies: null,
        sdkClient: null,
      }),
    ).rejects.toThrow(
      '"twenty-client-sdk/core" cannot be imported by a front component',
    );
  });
});
