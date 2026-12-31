import * as fs from 'fs';
import * as path from 'path';
import * as prettier from 'prettier';
import { z } from 'zod';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { BUNDLED_MCP_SERVERS } from 'src/engine/core-modules/application/application-bundled/mcp-servers/constants/bundled-mcp-servers.constant';

import {
  MCP_CONNECTOR_DIRECTORY_API_URL,
  MCP_REGISTRY_API_URL,
} from './constants/mcp-catalog-sources.constant';
import { mcpConnectorDirectoryEntrySchema } from './types/mcp-connector-directory-entry.schema';
import { type McpConnectorDirectoryEntry } from './types/mcp-connector-directory-entry.type';
import { mcpRegistryServerSchema } from './types/mcp-registry-server.schema';
import { type McpRegistryServer } from './types/mcp-registry-server.type';
import { syncBundledMcpServer } from './utils/sync-bundled-mcp-server.util';

const CATALOG_PATH = path.resolve(
  __dirname,
  '..',
  '..',
  'src',
  'engine',
  'core-modules',
  'application',
  'application-bundled',
  'mcp-servers',
  'bundled-mcp-servers.json',
);

const registryResponseSchema = z.object({ server: mcpRegistryServerSchema });

const connectorDirectoryPageSchema = z.object({
  servers: z.array(mcpConnectorDirectoryEntrySchema),
  metadata: z.object({ nextCursor: z.string().nullish() }).nullish(),
});

// oxlint-disable no-console
const log = console.log;
const warn = console.warn;
// oxlint-enable no-console

const readArguments = (flag: string): string[] =>
  process.argv.flatMap((argument, index) =>
    argument === flag && isDefined(process.argv[index + 1])
      ? [process.argv[index + 1]]
      : [],
  );

const fetchJson = async <TSchema extends z.ZodTypeAny>({
  url,
  schema,
}: {
  url: string;
  schema: TSchema;
}): Promise<z.infer<TSchema> | undefined> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });

  if (response.status === 404) {
    return undefined;
  }

  if (!response.ok) {
    throw new Error(`${url} returned ${response.status}`);
  }

  return schema.parse(await response.json());
};

const fetchConnectorDirectory = async (): Promise<
  McpConnectorDirectoryEntry[]
> => {
  const entries: McpConnectorDirectoryEntry[] = [];
  let cursor: string | undefined;

  do {
    const page = await fetchJson({
      url: isDefined(cursor)
        ? `${MCP_CONNECTOR_DIRECTORY_API_URL}&cursor=${encodeURIComponent(cursor)}`
        : MCP_CONNECTOR_DIRECTORY_API_URL,
      schema: connectorDirectoryPageSchema,
    });

    entries.push(...(page?.servers ?? []));
    cursor = isNonEmptyArray(page?.servers)
      ? (page.metadata?.nextCursor ?? undefined)
      : undefined;
  } while (isDefined(cursor));

  return entries;
};

const fetchRegistryServer = async (
  registryName: string,
): Promise<McpRegistryServer | undefined> =>
  (
    await fetchJson({
      url: `${MCP_REGISTRY_API_URL}/${encodeURIComponent(registryName)}/versions/latest`,
      schema: registryResponseSchema,
    })
  )?.server;

const main = async () => {
  const committedMcpServers = BUNDLED_MCP_SERVERS;
  const registryNames = [
    ...new Set([
      ...committedMcpServers.map(({ registryName }) => registryName),
      ...readArguments('--add'),
    ]),
  ];

  // The directory only enriches a listing, so the sync still runs without it
  const connectorDirectory = await fetchConnectorDirectory().catch((error) => {
    warn(`Connector directory unavailable: ${error}`);

    return [];
  });

  if (!isNonEmptyArray(connectorDirectory)) {
    warn('No connector directory entry, keeping committed servers as they are');
  }

  const mcpServers = await Promise.all(
    registryNames.map((registryName) =>
      syncBundledMcpServer({
        registryName,
        committedMcpServer: committedMcpServers.find(
          (mcpServer) => mcpServer.registryName === registryName,
        ),
        connectorDirectory,
        fetchRegistryServer,
      }),
    ),
  );

  const sortedMcpServers = mcpServers.sort((mcpServerA, mcpServerB) =>
    mcpServerA.label.localeCompare(mcpServerB.label),
  );

  fs.writeFileSync(
    CATALOG_PATH,
    await prettier.format(JSON.stringify(sortedMcpServers), { parser: 'json' }),
  );

  log(`Wrote ${sortedMcpServers.length} MCP servers to ${CATALOG_PATH}`);
};

main().catch((error) => {
  // oxlint-disable-next-line no-console
  console.error('MCP catalog sync failed:', error);
  process.exit(1);
});
