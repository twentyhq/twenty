import { formatToolReference } from '@/ai/utils/format-tool-reference.util';

describe('formatToolReference', () => {
  it('should format a tool reference with its name and label', () => {
    expect(
      formatToolReference({ toolName: 'send_email', label: 'Send email' }),
    ).toBe('[[tool:send_email:Send email]]');
  });

  it.each(['Search [beta', 'Search\nissues'])(
    'should use the tool name when the label %j would break the reference',
    (label) => {
      expect(formatToolReference({ toolName: 'search', label })).toBe(
        '[[tool:search:search]]',
      );
    },
  );
});
