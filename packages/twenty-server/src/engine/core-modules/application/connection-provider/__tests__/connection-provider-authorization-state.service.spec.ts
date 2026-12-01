import { ConnectionProviderAuthorizationStateService } from 'src/engine/core-modules/application/connection-provider/connection-provider-authorization-state.service';
import { ConnectionProviderException } from 'src/engine/core-modules/application/connection-provider/connection-provider.exception';
import { type ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { type JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';

const SIGNED_STATE = `header.${'payload'.repeat(100)}.signature`;

const buildService = () => {
  const cache = new Map<string, unknown>();
  const cacheStorage = {
    get: jest.fn(async (key: string) => cache.get(key)),
    set: jest.fn(async (key: string, value: unknown) => {
      cache.set(key, value);
    }),
  } as unknown as CacheStorageService;
  const jwtWrapperService = {
    signAsyncOrThrow: jest.fn(async () => SIGNED_STATE),
    verifyJwtToken: jest.fn(async (token: string) => {
      if (token !== SIGNED_STATE) {
        throw new Error('invalid signature');
      }

      return { type: JwtTokenTypeEnum.APP_OAUTH_STATE, workspaceId: 'ws' };
    }),
  } as unknown as JwtWrapperService;

  return new ConnectionProviderAuthorizationStateService(
    jwtWrapperService,
    cacheStorage,
  );
};

const AUTHORIZATION_ARGS = {
  connectionProvider: {
    id: 'provider',
    scope: 'USER',
  } as ConnectionProviderEntity,
  workspaceId: 'ws',
  userId: 'user',
  userWorkspaceId: 'user-workspace',
  reconnectingConnectedAccountId: null,
  redirectLocation: null,
  flowSecrets: null,
  expiresIn: '10m',
};

describe('ConnectionProviderAuthorizationStateService', () => {
  it('hands out a reference short enough for providers that cap the state length', async () => {
    const service = buildService();

    const stateReference = await service.signAsReference(AUTHORIZATION_ARGS);

    expect(stateReference.length).toBeLessThanOrEqual(256);
    await expect(service.verifyOrThrow(stateReference)).resolves.toMatchObject({
      workspaceId: 'ws',
    });
  });

  it('still accepts a signed state that was not stored as a reference', async () => {
    const service = buildService();

    await expect(service.verifyOrThrow(SIGNED_STATE)).resolves.toMatchObject({
      workspaceId: 'ws',
    });
  });

  it('rejects a reference it never issued', async () => {
    const service = buildService();
    const stateReference = await service.signAsReference(AUTHORIZATION_ARGS);

    await expect(
      service.verifyOrThrow(`${stateReference}invalid`),
    ).rejects.toThrow(ConnectionProviderException);
  });
});
