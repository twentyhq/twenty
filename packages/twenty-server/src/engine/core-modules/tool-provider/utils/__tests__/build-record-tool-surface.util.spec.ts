import { ToolCategory } from 'twenty-shared/ai';

import { GENERIC_RECORD_TOOL_NAMES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-names.constant';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { buildRecordToolSurface } from 'src/engine/core-modules/tool-provider/utils/build-record-tool-surface.util';

const FIND_MANY_PEOPLE: ToolIndexEntry = {
  name: 'find_many_people',
  label: 'Find people',
  description: 'Find people',
  category: ToolCategory.DATABASE_CRUD,
  executionRef: {
    kind: 'database_crud',
    objectNameSingular: 'person',
    operation: 'find_many',
  },
  objectName: 'person',
  operation: 'find_many',
};

const SEND_EMAIL: ToolIndexEntry = {
  name: 'send_email',
  label: 'Send email',
  description: 'Send email',
  category: ToolCategory.ACTION,
  executionRef: { kind: 'static', toolId: 'send_email' },
};

const buildSurface = ({
  style,
  toolCatalog,
}: Pick<
  Parameters<typeof buildRecordToolSurface>[0],
  'style' | 'toolCatalog'
>) =>
  buildRecordToolSurface({
    style,
    toolCatalog,
    toolRegistry: { resolveAndExecuteDatabaseCrud: jest.fn() },
    context: { workspaceId: 'workspace-id' },
  });

describe('buildRecordToolSurface', () => {
  it('should replace the per-object record tools with the generic ones', () => {
    const { recordTools, replacedToolNames } = buildSurface({
      style: 'generic',
      toolCatalog: [FIND_MANY_PEOPLE, SEND_EMAIL],
    });

    expect(Object.keys(recordTools)).toEqual(GENERIC_RECORD_TOOL_NAMES);
    expect([...replacedToolNames]).toEqual(['find_many_people']);
  });

  it('should keep the per-object record tools in the per-object style', () => {
    const { recordTools, replacedToolNames } = buildSurface({
      style: 'perObject',
      toolCatalog: [FIND_MANY_PEOPLE, SEND_EMAIL],
    });

    expect(recordTools).toEqual({});
    expect(replacedToolNames.size).toBe(0);
  });

  it('should still offer the generic record tools when the catalog reaches no records', () => {
    const { recordTools, replacedToolNames } = buildSurface({
      style: 'generic',
      toolCatalog: [SEND_EMAIL],
    });

    expect(Object.keys(recordTools)).toEqual(GENERIC_RECORD_TOOL_NAMES);
    expect(replacedToolNames.size).toBe(0);
  });
});
