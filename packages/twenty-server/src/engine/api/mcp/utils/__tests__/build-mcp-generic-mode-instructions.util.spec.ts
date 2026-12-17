import { buildMcpGenericModeInstructions } from 'src/engine/api/mcp/utils/build-mcp-generic-mode-instructions.util';

// Claude Code truncates a server's instructions past about 2 KB; bytes are the stricter count
const CLAUDE_CODE_INSTRUCTIONS_LIMIT_IN_BYTES = 2_048;

describe('buildMcpGenericModeInstructions', () => {
  it('should fit within the instruction length MCP clients keep', () => {
    expect(
      Buffer.byteLength(buildMcpGenericModeInstructions(), 'utf8'),
    ).toBeLessThanOrEqual(CLAUDE_CODE_INSTRUCTIONS_LIMIT_IN_BYTES);
  });

  it('should send the model to the workspace schema before anything else', () => {
    const instructions = buildMcpGenericModeInstructions();

    expect(instructions).toContain('get_workspace_schema()');
    expect(instructions.indexOf('get_workspace_schema()')).toBeLessThan(
      instructions.indexOf('find_records'),
    );
  });

  it('should attach notes through the junction object the record tools can write', () => {
    const instructions = buildMcpGenericModeInstructions();

    expect(instructions).toContain('noteTarget');
    expect(instructions).not.toContain('targetRecordId');
  });
});
