import { annotateGenericRecordTools } from 'src/engine/api/mcp/utils/annotate-generic-record-tools.util';
import { createGenericRecordTools } from 'src/engine/core-modules/tool-provider/tools/generic-record-tools.tool';

describe('annotateGenericRecordTools', () => {
  it('should mark reads read-only and writes as writes', () => {
    const tools = annotateGenericRecordTools(
      createGenericRecordTools({
        toolRegistry: { resolveAndExecuteDatabaseCrud: jest.fn() },
        context: { workspaceId: 'workspace-id' },
      }),
    );

    expect(tools.find_records.annotations.readOnlyHint).toBe(true);
    expect(tools.group_records.annotations.readOnlyHint).toBe(true);
    expect(tools.create_records.annotations.readOnlyHint).toBe(false);
    expect(tools.delete_records.annotations).toMatchObject({
      readOnlyHint: false,
      destructiveHint: true,
    });
  });
});
