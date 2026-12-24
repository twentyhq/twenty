import { getRoleApplicationContentDescription } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationContentDescription';

const EMPTY_CONTENT = {
  logicFunctions: [],
  agents: [],
  skills: [],
  mcpServers: [],
};

describe('getRoleApplicationContentDescription', () => {
  it('counts what the app runs, skipping empty types', () => {
    expect(
      getRoleApplicationContentDescription({
        applicationName: 'Exa',
        content: {
          ...EMPTY_CONTENT,
          logicFunctions: [{}, {}],
          skills: [{}],
        },
      }),
    ).toBe('Exa adds 2 logic functions and 1 skill');
  });

  it('lists every type the app adds', () => {
    expect(
      getRoleApplicationContentDescription({
        applicationName: 'Custom',
        content: {
          logicFunctions: [{}],
          agents: [{}, {}],
          skills: [{}],
          mcpServers: [{}],
        },
      }),
    ).toBe('Custom adds 1 logic function, 2 agents, 1 skill, and 1 MCP server');
  });

  it('says so when the app runs nothing', () => {
    expect(
      getRoleApplicationContentDescription({
        applicationName: 'Notifications',
        content: EMPTY_CONTENT,
      }),
    ).toBe(
      'Notifications adds no logic functions, agents, skills or MCP servers',
    );
  });
});
