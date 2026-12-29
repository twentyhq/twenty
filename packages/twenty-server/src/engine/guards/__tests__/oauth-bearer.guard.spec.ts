import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { buildExecutionContextMock } from 'test/utils/build-execution-context-mock.util';

import { OAuthBearerGuard } from 'src/engine/guards/oauth-bearer.guard';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';

describe('OAuthBearerGuard', () => {
  let guard: OAuthBearerGuard;
  let jwtAuthGuard: jest.Mocked<JwtAuthGuard>;

  const mockSetHeader = jest.fn();
  const buildContext = (originalUrl = '/mcp'): ExecutionContext =>
    buildExecutionContextMock({
      request: {
        protocol: 'https',
        originalUrl,
        get: (name: string) =>
          name === 'host' ? 'acme.twenty.com' : undefined,
      },
      response: { setHeader: mockSetHeader },
    });

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        OAuthBearerGuard,
        { provide: JwtAuthGuard, useValue: { canActivate: jest.fn() } },
      ],
    }).compile();

    guard = module.get(OAuthBearerGuard);
    jwtAuthGuard = module.get(JwtAuthGuard);
    mockSetHeader.mockClear();
  });

  it('should return true when JwtAuthGuard passes', async () => {
    jwtAuthGuard.canActivate.mockResolvedValue(true);

    const result = await guard.canActivate(buildContext());

    expect(result).toBe(true);
    expect(mockSetHeader).not.toHaveBeenCalled();
  });

  it.each([
    ['/mcp', '/mcp'],
    ['/oauth/userinfo', ''],
  ])(
    'should challenge %s with the metadata of its resource and throw when auth fails',
    async (originalUrl, resourcePath) => {
      jwtAuthGuard.canActivate.mockResolvedValue(false);

      await expect(
        guard.canActivate(buildContext(originalUrl)),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockSetHeader).toHaveBeenCalledWith(
        'WWW-Authenticate',
        `Bearer resource_metadata="https://acme.twenty.com/.well-known/oauth-protected-resource${resourcePath}", scope="api profile"`,
      );
    },
  );
});
