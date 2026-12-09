import { getMcpToolAnnotations } from 'src/engine/api/mcp/utils/get-mcp-tool-annotations.util';

describe('getMcpToolAnnotations', () => {
  it('should mark a read-only tool as closed world and not destructive', () => {
    expect(getMcpToolAnnotations({ isReadOnly: true })).toEqual({
      readOnlyHint: true,
      openWorldHint: false,
      destructiveHint: false,
    });
  });

  it('should mark a read-only tool that reaches outside the workspace as open world', () => {
    expect(
      getMcpToolAnnotations({ isReadOnly: true, isOpenWorld: true }),
    ).toEqual({
      readOnlyHint: true,
      openWorldHint: true,
      destructiveHint: false,
    });
  });

  it('should mark a plain write tool as closed world and not destructive', () => {
    expect(getMcpToolAnnotations({})).toEqual({
      readOnlyHint: false,
      openWorldHint: false,
      destructiveHint: false,
    });
  });

  it('should flag a tool that overwrites or deletes data as destructive', () => {
    expect(getMcpToolAnnotations({ isDestructive: true })).toEqual({
      readOnlyHint: false,
      openWorldHint: false,
      destructiveHint: true,
    });
  });

  it('should mark a tool with an irreversible effect outside the workspace as open world and destructive', () => {
    expect(
      getMcpToolAnnotations({ isDestructive: true, isOpenWorld: true }),
    ).toEqual({
      readOnlyHint: false,
      openWorldHint: true,
      destructiveHint: true,
    });
  });
});
