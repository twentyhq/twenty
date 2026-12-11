import { describe, expect, it } from 'vitest';

import { generateGoogleChatConnectCode } from 'src/logic-functions/utils/generate-google-chat-connect-code';
import { parseGoogleChatConnectCode } from 'src/logic-functions/utils/parse-google-chat-connect-code';

describe('reading a connect code from a message', () => {
  it('reads a generated code back, whatever its case', () => {
    const connectCode = generateGoogleChatConnectCode();

    expect(parseGoogleChatConnectCode(`connect ${connectCode}`)).toBe(
      connectCode,
    );
    expect(
      parseGoogleChatConnectCode(`  /Connect ${connectCode.toLowerCase()} `),
    ).toBe(connectCode);
  });

  it.each([
    'connect',
    'connect ABCD-EFGH',
    'please connect ABCD-EFGH-JKLM',
    'connect ABCD-EFGH-JKLM now',
    'how do I connect my account?',
  ])('reads no code from %j', (text) => {
    expect(parseGoogleChatConnectCode(text)).toBeUndefined();
  });
});
