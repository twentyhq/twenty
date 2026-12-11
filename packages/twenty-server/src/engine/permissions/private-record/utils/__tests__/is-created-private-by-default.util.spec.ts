/* @license Enterprise */

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';

import { isCreatedPrivateByDefault } from 'src/engine/permissions/private-record/utils/is-created-private-by-default.util';

describe('isCreatedPrivateByDefault', () => {
  it.each([
    {
      objectName: 'agentChatThread',
      featureFlagsMap: {},
      expected: true,
    },
    {
      objectName: 'agentChatThread',
      featureFlagsMap: {
        [FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED]: false,
      },
      expected: true,
    },
    {
      objectName: 'agentChatThread',
      featureFlagsMap: {
        [FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED]: true,
      },
      expected: false,
    },
    {
      objectName: 'agentChatThreadParticipant',
      featureFlagsMap: {},
      expected: true,
    },
    {
      objectName: 'company',
      featureFlagsMap: {},
      expected: false,
    },
  ] as const)(
    'should return $expected for $objectName with flags $featureFlagsMap',
    ({ objectName, featureFlagsMap, expected }) => {
      expect(
        isCreatedPrivateByDefault({
          flatObjectMetadata: STANDARD_OBJECTS[objectName],
          featureFlagsMap,
        }),
      ).toBe(expected);
    },
  );
});
