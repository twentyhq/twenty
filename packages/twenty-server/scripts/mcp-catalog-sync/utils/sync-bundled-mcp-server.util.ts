import isEqual from 'lodash.isequal';
import semver from 'semver';
import { type ApplicationCategory } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type BundledMcpServer } from 'src/engine/core-modules/application/application-bundled/mcp-servers/types/bundled-mcp-server.type';

import { type McpConnectorDirectoryEntry } from '../types/mcp-connector-directory-entry.type';
import { type McpRegistryServer } from '../types/mcp-registry-server.type';
import { buildBundledMcpServer } from './build-bundled-mcp-server.util';

const INITIAL_VERSION = '1.0.0';
const DEFAULT_CATEGORIES: ApplicationCategory[] = ['Other'];

export const syncBundledMcpServer = async ({
  registryName,
  committedMcpServer,
  connectorDirectory,
  fetchRegistryServer,
}: {
  registryName: string;
  committedMcpServer: BundledMcpServer | undefined;
  connectorDirectory: McpConnectorDirectoryEntry[];
  fetchRegistryServer: (
    registryName: string,
  ) => Promise<McpRegistryServer | undefined>;
}): Promise<BundledMcpServer> => {
  // Rebuilding without the directory would drop the copy it provides
  if (!isNonEmptyArray(connectorDirectory) && isDefined(committedMcpServer)) {
    return committedMcpServer;
  }

  const publishedServer = await fetchRegistryServer(registryName);
  const directoryEntry = connectorDirectory.find(
    ({ server }) =>
      server.name === registryName ||
      server.remotes?.some(({ url }) =>
        publishedServer?.remotes?.some((remote) => remote.url === url),
      ),
  );
  // Some vendors publish to the connector directory only
  const registryServer = publishedServer ?? directoryEntry?.server;

  if (!isDefined(registryServer)) {
    if (isDefined(committedMcpServer)) {
      return committedMcpServer;
    }

    throw new Error(
      `${registryName} is in neither the MCP registry nor the connector directory`,
    );
  }

  const mcpServer = buildBundledMcpServer({ registryServer, directoryEntry });

  if (!isDefined(mcpServer)) {
    throw new Error(
      `${registryName} has no remote that can be added in one click`,
    );
  }

  if (!isDefined(committedMcpServer)) {
    return {
      ...mcpServer,
      version: INITIAL_VERSION,
      categories: DEFAULT_CATEGORIES,
    };
  }

  const {
    version: committedVersion,
    categories,
    ...committedContent
  } = committedMcpServer;

  if (isEqual(mcpServer, committedContent)) {
    return committedMcpServer;
  }

  const bumpedVersion = semver.inc(committedVersion, 'patch');

  if (!isDefined(bumpedVersion)) {
    throw new Error(
      `${registryName} changed but its committed version "${committedVersion}" is not valid semver`,
    );
  }

  // Workspaces only upgrade an installed app when its version increases
  return { ...mcpServer, version: bumpedVersion, categories };
};
