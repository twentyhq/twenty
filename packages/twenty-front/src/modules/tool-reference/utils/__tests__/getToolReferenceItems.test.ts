import { ToolCategory } from 'twenty-shared/ai';

import { getToolReferenceItems } from '@/tool-reference/utils/getToolReferenceItems';

const TOOL_INDEX = [
  {
    name: 'send_email',
    label: 'Send email',
    description: 'Send an email',
    category: ToolCategory.ACTION,
    icon: 'IconMail',
  },
  {
    name: 'app_score_leads',
    label: 'Score leads',
    description: 'Score inbound leads',
    category: ToolCategory.LOGIC_FUNCTION,
    icon: null,
  },
  {
    name: 'mcp__linear__create_issue',
    label: 'create_issue',
    description: 'Create an issue (MCP server: Linear)',
    category: ToolCategory.MCP,
    icon: 'IconSparkles',
  },
  {
    name: 'find_many_people',
    label: 'Find people',
    description: 'Find people',
    category: ToolCategory.DATABASE_CRUD,
    icon: null,
  },
  {
    name: 'create_file_upload',
    label: 'Create file upload',
    description: 'Create a file upload',
    category: ToolCategory.ACTION,
    icon: null,
  },
];

const getNames = (query: string) =>
  getToolReferenceItems({ toolIndex: TOOL_INDEX, query }).map(
    ({ name }) => name,
  );

describe('getToolReferenceItems', () => {
  it('should list tools by label, without record tools and tools a chat cannot call', () => {
    expect(getNames('')).toEqual([
      'mcp__linear__create_issue',
      'app_score_leads',
      'send_email',
    ]);
  });

  it('should match the label and the name', () => {
    expect(getNames('SCORE LEADS')).toEqual(['app_score_leads']);
    expect(getNames('send_')).toEqual(['send_email']);
    expect(getNames('create issue')).toEqual(['mcp__linear__create_issue']);
    expect(getNames('unknown')).toEqual([]);
  });

  it('should leave the icon empty when the tool has none', () => {
    expect(
      getToolReferenceItems({ toolIndex: TOOL_INDEX, query: 'score' }),
    ).toEqual([
      {
        name: 'app_score_leads',
        label: 'Score leads',
        description: 'Score inbound leads',
        icon: null,
      },
    ]);
  });
});
