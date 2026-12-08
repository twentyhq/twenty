import { ToolCategory } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';

import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { buildToolCatalogSection } from 'src/engine/core-modules/tool-provider/utils/build-tool-catalog-section.util';

const TOOL_CATALOG: ToolIndexEntry[] = [
  {
    name: 'list_record_page_layouts',
    label: 'List record page layouts',
    description: 'List record page layouts',
    category: ToolCategory.PAGE_LAYOUT,
    executionRef: { kind: 'static', toolId: 'list_record_page_layouts' },
  },
];

describe('buildToolCatalogSection', () => {
  it('should not mention unusable tools when the role can use every tool', () => {
    expect(
      buildToolCatalogSection({
        toolCatalog: TOOL_CATALOG,
        preloadedTools: [],
      }),
    ).not.toContain('Tools the Current Role Cannot Use');
  });

  it('should list the tools the role cannot use under the permission they need', () => {
    const section = buildToolCatalogSection({
      toolCatalog: TOOL_CATALOG,
      preloadedTools: [],
      permissionDeniedTools: [
        {
          name: 'create_complete_dashboard',
          category: ToolCategory.PAGE_LAYOUT,
          missingPermissionFlags: [PermissionFlagType.LAYOUTS],
        },
        {
          name: 'get_dashboard',
          category: ToolCategory.PAGE_LAYOUT,
          missingPermissionFlags: [PermissionFlagType.LAYOUTS],
        },
        {
          name: 'update_field_metadata',
          category: ToolCategory.METADATA,
          missingPermissionFlags: [PermissionFlagType.DATA_MODEL],
        },
      ],
    });

    expect(section).toContain('### Tools the Current Role Cannot Use');
    expect(section).toContain(
      '- Needs the "Layouts" permission: `create_complete_dashboard`, `get_dashboard`',
    );
    expect(section).toContain(
      '- Needs the "Data Model" permission: `update_field_metadata`',
    );
    expect(section).toContain(
      'A workspace admin can grant it in Settings → Members → Roles.',
    );
    expect(section).toContain(
      '#### Page Layout Tools (manage dashboards, tabs and widgets, and place components on dashboard or record pages) (1 tools)\n- `list_record_page_layouts`',
    );
  });
});
