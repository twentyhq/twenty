import { type BundledMcpServer } from 'src/engine/core-modules/application/application-bundled/mcp-servers/types/bundled-mcp-server.type';

import { type McpConnectorDirectoryEntry } from '../types/mcp-connector-directory-entry.type';
import { syncBundledMcpServer } from '../utils/sync-bundled-mcp-server.util';

const committedMcpServer: BundledMcpServer = {
  registryName: 'com.acme/mcp',
  universalIdentifier: '9c34256f-fecf-5369-a39f-f4a4b9539fd4',
  version: '1.0.3',
  name: 'acme',
  label: 'Acme',
  author: 'Acme',
  description: 'Written by hand',
  aboutDescription: null,
  websiteUrl: 'https://acme.com',
  logoUrl: null,
  url: 'https://mcp.acme.com/mcp',
  categories: ['Productivity'],
};

const registryServer = {
  name: 'com.acme/mcp',
  description: 'Published by Acme',
  remotes: [{ type: 'streamable-http', url: 'https://mcp.acme.com/mcp' }],
};

const otherVendorDirectory: McpConnectorDirectoryEntry[] = [
  {
    server: { name: 'com.other/mcp' },
    _meta: { 'com.anthropic.api/mcp-registry': null },
  },
];

describe('syncBundledMcpServer', () => {
  it('should keep a committed entry when the connector directory is empty', async () => {
    expect(
      await syncBundledMcpServer({
        registryName: 'com.acme/mcp',
        committedMcpServer,
        connectorDirectory: [],
        fetchRegistryServer: async () => registryServer,
      }),
    ).toEqual(committedMcpServer);
  });

  it('should keep a committed entry that no source lists', async () => {
    expect(
      await syncBundledMcpServer({
        registryName: 'com.acme/mcp',
        committedMcpServer,
        connectorDirectory: otherVendorDirectory,
        fetchRegistryServer: async () => undefined,
      }),
    ).toEqual(committedMcpServer);
  });

  it('should bump the version and keep the categories of an entry whose content changed', async () => {
    expect(
      await syncBundledMcpServer({
        registryName: 'com.acme/mcp',
        committedMcpServer,
        connectorDirectory: otherVendorDirectory,
        fetchRegistryServer: async () => registryServer,
      }),
    ).toMatchObject({
      version: '1.0.4',
      description: 'Published by Acme',
      categories: ['Productivity'],
    });
  });

  it('should add a new entry while the connector directory is empty', async () => {
    expect(
      await syncBundledMcpServer({
        registryName: 'com.acme/mcp',
        committedMcpServer: undefined,
        connectorDirectory: [],
        fetchRegistryServer: async () => registryServer,
      }),
    ).toMatchObject({
      version: '1.0.0',
      url: 'https://mcp.acme.com/mcp',
      categories: ['Other'],
    });
  });

  it('should reject a new entry that no source lists', async () => {
    await expect(
      syncBundledMcpServer({
        registryName: 'com.acme/mcp',
        committedMcpServer: undefined,
        connectorDirectory: otherVendorDirectory,
        fetchRegistryServer: async () => undefined,
      }),
    ).rejects.toThrow('neither the MCP registry nor the connector directory');
  });
});
