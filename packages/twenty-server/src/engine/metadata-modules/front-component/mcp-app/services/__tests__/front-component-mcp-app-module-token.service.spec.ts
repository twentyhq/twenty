import { Test } from '@nestjs/testing';

import { type JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { FRONT_COMPONENT_MCP_APP_MODULE_TOKEN_PERIOD_MS } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-module-token-period-ms.constant';
import { FrontComponentMcpAppModuleTokenService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app-module-token.service';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const FRONT_COMPONENT_ID = '20202020-0000-4000-8000-000000000002';
const PERIOD_START = 1000 * FRONT_COMPONENT_MCP_APP_MODULE_TOKEN_PERIOD_MS;

let tokenService: FrontComponentMcpAppModuleTokenService;

const createTokenAt = (now: number) => {
  jest.setSystemTime(now);

  return tokenService.createToken({
    workspaceId: WORKSPACE_ID,
    frontComponentId: FRONT_COMPONENT_ID,
  });
};

const isTokenValidAt = ({
  now,
  token,
  workspaceId = WORKSPACE_ID,
  frontComponentId = FRONT_COMPONENT_ID,
}: {
  now: number;
  token: string;
  workspaceId?: string;
  frontComponentId?: string;
}) => {
  jest.setSystemTime(now);

  return tokenService.isTokenValid({ workspaceId, frontComponentId, token });
};

describe('FrontComponentMcpAppModuleTokenService', () => {
  beforeAll(async () => {
    const testingModule = await Test.createTestingModule({
      providers: [
        FrontComponentMcpAppModuleTokenService,
        {
          provide: JwtWrapperService,
          useValue: {
            generateAppSecret: (
              type: JwtTokenTypeEnum,
              appSecretBody: string,
            ) => `app-secret-${type}-${appSecretBody}`,
          },
        },
      ],
    }).compile();

    tokenService = testingModule.get(FrontComponentMcpAppModuleTokenService);
  });

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should give the same token throughout a period', () => {
    expect(createTokenAt(PERIOD_START)).toBe(
      createTokenAt(
        PERIOD_START + FRONT_COMPONENT_MCP_APP_MODULE_TOKEN_PERIOD_MS - 1,
      ),
    );
    expect(createTokenAt(PERIOD_START)).not.toBe(
      createTokenAt(
        PERIOD_START + FRONT_COMPONENT_MCP_APP_MODULE_TOKEN_PERIOD_MS,
      ),
    );
  });

  it('should accept a token in its period and the next one only', () => {
    const token = createTokenAt(PERIOD_START);

    expect(isTokenValidAt({ now: PERIOD_START, token })).toBe(true);
    expect(
      isTokenValidAt({
        now:
          PERIOD_START + 2 * FRONT_COMPONENT_MCP_APP_MODULE_TOKEN_PERIOD_MS - 1,
        token,
      }),
    ).toBe(true);
    expect(
      isTokenValidAt({
        now: PERIOD_START + 2 * FRONT_COMPONENT_MCP_APP_MODULE_TOKEN_PERIOD_MS,
        token,
      }),
    ).toBe(false);
    expect(isTokenValidAt({ now: PERIOD_START - 1, token })).toBe(false);
  });

  it('should refuse a token made for another component or workspace', () => {
    const token = createTokenAt(PERIOD_START);

    expect(
      isTokenValidAt({
        now: PERIOD_START,
        token,
        frontComponentId: '20202020-0000-4000-8000-000000000003',
      }),
    ).toBe(false);
    expect(
      isTokenValidAt({
        now: PERIOD_START,
        token,
        workspaceId: '20202020-0000-4000-8000-000000000003',
      }),
    ).toBe(false);
  });

  it.each([
    [
      'a tampered signature',
      (token: string) =>
        `${token.slice(0, -1)}${token.endsWith('A') ? 'B' : 'A'}`,
    ],
    ['an earlier period', (token: string) => token.replace(/^\d+/, '999')],
    ['no period', (token: string) => token.split('.')[1]],
    ['an empty value', () => ''],
  ])('should refuse %s', (_, alterToken) => {
    const token = alterToken(createTokenAt(PERIOD_START));

    expect(isTokenValidAt({ now: PERIOD_START, token })).toBe(false);
  });
});
