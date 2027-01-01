import { humanizeToolName } from '@/ai/utils/humanize-tool-name.util';

describe('humanizeToolName', () => {
  it('turns a snake_case tool name into a sentence case label', () => {
    expect(humanizeToolName('create_complete_workflow')).toBe(
      'Create complete workflow',
    );
  });

  it('splits on dots and hyphens', () => {
    expect(humanizeToolName('linear.create-issue')).toBe('Linear create issue');
  });

  it('ignores repeated and surrounding separators', () => {
    expect(humanizeToolName('_list__roles_')).toBe('List roles');
  });

  it('keeps the casing of the words it is given', () => {
    expect(humanizeToolName('send_HTTP_request')).toBe('Send HTTP request');
  });

  it('returns an empty string for a name made of separators only', () => {
    expect(humanizeToolName('__')).toBe('');
  });
});
