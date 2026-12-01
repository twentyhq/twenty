import { describe, expect, it } from 'vitest';

import { replaceChatReferences } from '../replaceChatReferences';

describe('replaceChatReferences', () => {
  it('turns record mentions into links named after the record', () => {
    expect(
      replaceChatReferences({
        text: 'I found [[record:company:d4759253-de06-415b-bca6-ede94a586804:Acme]] in Twenty.',
        frontendUrl: 'https://acme.twenty.com',
      }),
    ).toBe(
      'I found [Acme](https://acme.twenty.com/object/company/d4759253-de06-415b-bca6-ede94a586804) in Twenty.',
    );
  });

  it('leaves mentions inside code as written', () => {
    const text =
      'Use `[[record:company:d4759253-de06-415b-bca6-ede94a586804:Acme]]` as is.';

    expect(
      replaceChatReferences({ text, frontendUrl: 'https://acme.twenty.com' }),
    ).toBe(text);
  });

  it('leaves mentions inside fenced and double-backtick code as written', () => {
    const mention =
      '[[record:company:d4759253-de06-415b-bca6-ede94a586804:Acme]]';
    const text = `\`\`${mention}\`\`\n\n\`\`\`\n${mention}\n\`\`\``;

    expect(
      replaceChatReferences({ text, frontendUrl: 'https://acme.twenty.com' }),
    ).toBe(text);
  });

  it('leaves text without mentions as it is', () => {
    expect(
      replaceChatReferences({
        text: 'No **mentions** here.',
        frontendUrl: 'https://acme.twenty.com',
      }),
    ).toBe('No **mentions** here.');
  });
});
