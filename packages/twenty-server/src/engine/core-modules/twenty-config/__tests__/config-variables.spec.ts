import { Logger } from '@nestjs/common';

import { validate } from 'src/engine/core-modules/twenty-config/config-variables';

const LAMBDA_DRIVER_CONFIG: Record<string, string> = {
  LOGIC_FUNCTION_TYPE: 'LAMBDA',
  LOGIC_FUNCTION_LAMBDA_REGION: 'us-east-1',
  LOGIC_FUNCTION_LAMBDA_ROLE: 'arn:aws:iam::123456789012:role/logic-functions',
};

describe('validate', () => {
  beforeEach(() => {
    jest.spyOn(Logger, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['error,warn', ['error', 'warn']],
    ['["error","warn"]', ['error', 'warn']],
  ])('should parse LOG_LEVELS=%s', (logLevels, expected) => {
    expect(validate({ LOG_LEVELS: logLevels }).LOG_LEVELS).toStrictEqual(
      expected,
    );
  });

  it('should parse METER_DRIVER', () => {
    expect(validate({ METER_DRIVER: 'console' }).METER_DRIVER).toStrictEqual([
      'console',
    ]);
  });

  it('should parse TYPEORM_LOGGING', () => {
    expect(
      validate({ TYPEORM_LOGGING: 'query,error' }).TYPEORM_LOGGING,
    ).toStrictEqual(['query', 'error']);
  });

  it.each([
    ['LOG_LEVELS', 'error,info'],
    ['METER_DRIVER', 'Console'],
    ['TYPEORM_LOGGING', 'verbose'],
  ])('should reject an invalid %s value', (key, value) => {
    expect(() => validate({ [key]: value })).toThrow(
      'Config variables validation failed',
    );
    expect(Logger.error).toHaveBeenCalledWith(
      expect.stringContaining(`each value in ${key} must be one of`),
    );
  });

  it.each([
    [
      'LOGIC_FUNCTION_EGRESS_PROXY_URL',
      'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
      { LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY: 'private-key' },
    ],
    [
      'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
      'LOGIC_FUNCTION_EGRESS_PROXY_URL',
      { LOGIC_FUNCTION_EGRESS_PROXY_URL: 'http://egress-proxy:3128' },
    ],
    [
      'LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS',
      'LOGIC_FUNCTION_LAMBDA_SUBNET_IDS',
      {
        ...LAMBDA_DRIVER_CONFIG,
        LOGIC_FUNCTION_LAMBDA_SUBNET_IDS: 'subnet-0a1',
      },
    ],
    [
      'LOGIC_FUNCTION_LAMBDA_SUBNET_IDS',
      'LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS',
      {
        ...LAMBDA_DRIVER_CONFIG,
        LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS: 'sg-0c3',
      },
    ],
  ])('should require %s once %s is set', (missingKey, setKey, config) => {
    expect(() => validate(config)).toThrow(
      'Config variables validation failed',
    );
    expect(Logger.error).toHaveBeenCalledWith(
      `"${setKey}" is set but "${missingKey}" is not, set both or neither`,
    );
  });

  it.each(['https://egress-proxy:3128', 'http://egress-proxy'])(
    'should refuse the egress proxy address %s, since the proxy only speaks plain HTTP on an explicit port',
    (egressProxyUrl) => {
      expect(() =>
        validate({
          LOGIC_FUNCTION_EGRESS_PROXY_URL: egressProxyUrl,
          LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY: 'private-key',
        }),
      ).toThrow('Config variables validation failed');
      expect(Logger.error).toHaveBeenCalledWith(
        'LOGIC_FUNCTION_EGRESS_PROXY_URL must be an http:// address with a port, such as http://egress-proxy:3128',
      );
    },
  );

  it.each([
    {},
    {
      LOGIC_FUNCTION_EGRESS_PROXY_URL: 'http://egress-proxy:3128',
      LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY: 'private-key',
    },
  ])('should accept both egress proxy variables or neither', (config) => {
    expect(() => validate(config)).not.toThrow();
  });

  it.each([
    LAMBDA_DRIVER_CONFIG,
    {
      ...LAMBDA_DRIVER_CONFIG,
      LOGIC_FUNCTION_LAMBDA_SUBNET_IDS: 'subnet-0a1,subnet-0b2',
      LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS: 'sg-0c3',
    },
  ])('should accept both Lambda VPC variables or neither', (config) => {
    expect(() => validate(config)).not.toThrow();
  });
});
