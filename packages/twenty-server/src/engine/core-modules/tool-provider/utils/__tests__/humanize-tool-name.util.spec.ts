import { humanizeToolName } from 'src/engine/core-modules/tool-provider/utils/humanize-tool-name.util';

describe('humanizeToolName', () => {
  it('turns a snake_case tool name into a label', () => {
    expect(humanizeToolName('create_complete_workflow')).toBe(
      'Create Complete Workflow',
    );
  });

  it('ignores repeated underscores', () => {
    expect(humanizeToolName('list__roles_')).toBe('List Roles');
  });
});
