import { USAGE_LIMIT_DEFINITIONS } from 'src/engine/core-modules/usage-limit/constants/usage-limit-definitions.constant';
import { type Spender } from 'src/engine/core-modules/usage-limit/types/spender.type';
import { findSpeedLimitDefaultDefinitionsForSpenders } from 'src/engine/core-modules/usage-limit/utils/find-speed-limit-default-definitions-for-spenders.util';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';

const WORKSPACE_SPENDER: Spender = { spenderType: 'workspace', spenderId: '' };
const API_KEY_SPENDER: Spender = { spenderType: 'apiKey', spenderId: 'key' };
const APPLICATION_SPENDER: Spender = {
  spenderType: 'application',
  spenderId: 'application',
};
const USER_SPENDER: Spender = {
  spenderType: 'userWorkspace',
  spenderId: 'user-workspace',
};

const findApiLimitVariables = ({
  spenders,
  operationType = UsageOperationType.API_REQUEST,
}: {
  spenders: Spender[];
  operationType?: UsageOperationType;
}) =>
  findSpeedLimitDefaultDefinitionsForSpenders({
    speedLimitDefaultDefinitions:
      USAGE_LIMIT_DEFINITIONS[UsageResourceType.API].speed.defaults,
    spenders,
    operationType,
  }).map(({ limitValueConfigVariable }) => limitValueConfigVariable);

describe('findSpeedLimitDefaultDefinitionsForSpenders', () => {
  it('gives an API key both of its limits', () => {
    expect(
      findApiLimitVariables({ spenders: [API_KEY_SPENDER, WORKSPACE_SPENDER] }),
    ).toEqual([
      'API_RATE_LIMITING_SHORT_LIMIT',
      'API_RATE_LIMITING_LONG_LIMIT',
    ]);
  });

  it('gives an application only its own limit', () => {
    expect(
      findApiLimitVariables({
        spenders: [APPLICATION_SPENDER, WORKSPACE_SPENDER],
      }),
    ).toEqual(['APPLICATION_API_RATE_LIMITING_LIMIT']);
  });

  it('gives a logged-in user no API limit', () => {
    expect(
      findApiLimitVariables({ spenders: [USER_SPENDER, WORKSPACE_SPENDER] }),
    ).toEqual([]);
  });

  it('leaves out the limits of another operation', () => {
    expect(
      findApiLimitVariables({
        spenders: [API_KEY_SPENDER],
        operationType: UsageOperationType.WEBHOOK_CALL,
      }),
    ).toEqual([]);
  });
});
