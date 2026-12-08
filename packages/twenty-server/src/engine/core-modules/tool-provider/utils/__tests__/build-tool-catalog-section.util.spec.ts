import { PermissionFlagType } from 'twenty-shared/constants';

import { buildToolCatalogSection } from 'src/engine/core-modules/tool-provider/utils/build-tool-catalog-section.util';

describe('buildToolCatalogSection', () => {
  it('should not mention unusable tools when the role can use every tool', () => {
    expect(
      buildToolCatalogSection({ toolCatalog: [], preloadedTools: [] }),
    ).not.toContain('Tools the Current Role Cannot Use');
  });

  it('should list the tools the role cannot use under the permission they need', () => {
    const section = buildToolCatalogSection({
      toolCatalog: [],
      preloadedTools: [],
      permissionDeniedTools: [
        {
          name: 'create_complete_dashboard',
          missingPermissionFlags: [PermissionFlagType.LAYOUTS],
        },
        {
          name: 'get_dashboard',
          missingPermissionFlags: [PermissionFlagType.LAYOUTS],
        },
        {
          name: 'update_field_metadata',
          missingPermissionFlags: [PermissionFlagType.DATA_MODEL],
        },
      ],
    });

    expect(section).toContain(
      '- Needs the "Layouts" permission: `create_complete_dashboard`, `get_dashboard`',
    );
    expect(section).toContain(
      '- Needs the "Data Model" permission: `update_field_metadata`',
    );
  });
});
