import { writeFileSync } from 'node:fs';

const serverUrl = process.env.TWENTY_MCP_URL ?? 'https://api.twenty.com/mcp';
const apiKey = process.env.TWENTY_API_KEY;

if (!apiKey) {
  console.error('Set TWENTY_API_KEY to a key of a workspace with the standard objects.');
  process.exit(1);
}

const parseMcpResponse = (text) => {
  if (text.startsWith('{')) {
    return JSON.parse(text);
  }

  const data = text
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5))
    .join('');

  return JSON.parse(data);
};

const callMcp = async ({ method, params, sessionId }) => {
  const response = await fetch(serverUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...(sessionId ? { 'Mcp-Session-Id': sessionId } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: method, method, params }),
  });

  if (!response.ok) {
    throw new Error(`${method} failed with ${response.status}`);
  }

  return {
    body: parseMcpResponse(await response.text()),
    sessionId: response.headers.get('mcp-session-id') ?? sessionId,
  };
};

const initialized = await callMcp({
  method: 'initialize',
  params: {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'twenty-microsoft-365-app', version: '1.0.0' },
  },
});

const listedTools = [];
let cursor;

do {
  const { body } = await callMcp({
    method: 'tools/list',
    params: cursor ? { cursor } : {},
    sessionId: initialized.sessionId,
  });

  listedTools.push(...body.result.tools);
  cursor = body.result.nextCursor;
} while (cursor);

const tools = listedTools.map(({ name, description, inputSchema }) => ({
  name,
  description,
  inputSchema,
}));

const output = `${JSON.stringify({ tools }, null, 2)}\n`;
const nonAsciiCharacters = output.match(/[^\x00-\x7F]/g);

if (nonAsciiCharacters) {
  console.error(
    `Microsoft requires ASCII only; found ${[...new Set(nonAsciiCharacters)].join(' ')}. Fix the tool descriptions first.`,
  );
  process.exit(1);
}

writeFileSync(new URL('./mcptools.json', import.meta.url), output);

console.log(`Wrote ${tools.length} tools to mcptools.json`);
