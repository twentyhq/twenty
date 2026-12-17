import { randomUUID } from 'node:crypto';

import request from 'supertest';

type ReadFileMcpCallResult = {
  content: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; data: string; mimeType: string }
  >;
  isError?: boolean;
};

export const readFileThroughMcp = async (
  toolArguments: Record<string, unknown>,
): Promise<ReadFileMcpCallResult> => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .post('/mcp')
    .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/call',
        id: `call-${randomUUID()}`,
        params: { name: 'read_file', arguments: toolArguments },
      }),
    )
    .expect(200);

  return response.body.result;
};
