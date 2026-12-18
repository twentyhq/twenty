import { NETWORK_PROBE_ISOLATED_FUNCTION } from 'test/integration/isolated-function/constants/network-probe-isolated-function.constant';
import { createIsolatedFunctionService } from 'test/integration/isolated-function/utils/create-isolated-function-service.util';
import { type MarkerServer } from 'test/integration/types/marker-server.type';
import { startMarkerServer } from 'test/integration/utils/start-marker-server.util';

import { IsolatedFunctionExceptionCode } from 'src/engine/core-modules/isolated-function/exceptions/isolated-function.exception';
import { type IsolatedFunctionService } from 'src/engine/core-modules/isolated-function/services/isolated-function.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('Isolated function on the local driver', () => {
  let isolatedFunctionService: IsolatedFunctionService;
  let markerServer: MarkerServer;

  beforeAll(async () => {
    isolatedFunctionService = await createIsolatedFunctionService();
    markerServer = await startMarkerServer();
  });

  afterAll(async () => {
    await markerServer?.close();
  });

  it('runs the handler in a child process without network access', async () => {
    const markerUrl = markerServer.markerUrl('local-deny-all');

    const result = await isolatedFunctionService.invoke({
      isolatedFunction: NETWORK_PROBE_ISOLATED_FUNCTION,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      payload: { message: 'hello', urlToFetch: markerUrl },
      isolation: { egress: { type: 'denyAll' } },
    });

    expect(result).toEqual({ message: 'hello', networkOutcome: 'blocked' });
    expect(markerServer.hasMarker(markerUrl)).toBe(false);
  });

  it('refuses an allowlist it cannot enforce', async () => {
    await expect(
      isolatedFunctionService.invoke({
        isolatedFunction: NETWORK_PROBE_ISOLATED_FUNCTION,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        payload: {
          message: 'hello',
          urlToFetch: markerServer.markerUrl('local-allowlist'),
        },
        isolation: {
          egress: { type: 'allowlist', allowedOutboundHosts: ['127.0.0.1'] },
        },
      }),
    ).rejects.toMatchObject({
      code: IsolatedFunctionExceptionCode.ISOLATION_NOT_ENFORCEABLE,
    });
  });
});
