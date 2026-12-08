import { DiscoveryModule } from '@nestjs/core';
import { Test } from '@nestjs/testing';

import { ToolCategory } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { z } from 'zod';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { DefinedToolRegistryService } from 'src/engine/core-modules/tool-provider/services/defined-tool-registry.service';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AccessPolicyService } from 'src/engine/guards/access-policy/access-policy.service';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { type ToolAccessPolicyVerdict } from 'src/engine/guards/types/tool-access-policy-verdict.type';
import { PAGE_LAYOUT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/constants/page-layout-read-access-policy.constant';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { ROLE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-write-access-policy.constant';

const emptyInputSchema = z.object({});

@DefineTool({
  name: 'build_dashboard',
  category: ToolCategory.PAGE_LAYOUT,
  description: 'Build a dashboard.',
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
})
class BuildDashboardTool extends BaseTool<typeof emptyInputSchema> {
  readonly inputSchema = emptyInputSchema;

  async execute(): Promise<ToolOutput> {
    return { success: true, message: 'Built' };
  }
}

@DefineTool({
  name: 'read_layout',
  category: ToolCategory.PAGE_LAYOUT,
  description: 'Read a layout.',
  accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
})
class ReadLayoutTool extends BaseTool<typeof emptyInputSchema> {
  readonly inputSchema = emptyInputSchema;

  async execute(): Promise<ToolOutput> {
    return { success: true, message: 'Read' };
  }
}

@DefineTool({
  name: 'rename_role',
  category: ToolCategory.ROLE,
  description: 'Rename a role.',
  accessPolicy: ROLE_WRITE_ACCESS_POLICY,
})
class RenameRoleTool extends BaseTool<typeof emptyInputSchema> {
  readonly inputSchema = emptyInputSchema;

  async execute(): Promise<ToolOutput> {
    return { success: true, message: 'Renamed' };
  }
}

const TOOL_CONTEXT = { workspaceId: 'workspace-id' };

const buildRegistry = async (
  evaluateToolAccessPolicy: (args: {
    accessPolicy: AccessPolicy;
  }) => ToolAccessPolicyVerdict,
) => {
  const moduleRef = await Test.createTestingModule({
    imports: [DiscoveryModule],
    providers: [
      DefinedToolRegistryService,
      BuildDashboardTool,
      ReadLayoutTool,
      RenameRoleTool,
      {
        provide: AccessPolicyService,
        useValue: {
          evaluateToolAccessPolicy: jest.fn(async (args) =>
            evaluateToolAccessPolicy(args),
          ),
          isToolAccessPolicySatisfied: jest.fn(
            async (args) =>
              evaluateToolAccessPolicy(args).status === 'satisfied',
          ),
        },
      },
      {
        provide: FeatureFlagService,
        useValue: {
          getWorkspaceFeatureFlagsMap: jest.fn().mockResolvedValue({}),
        },
      },
    ],
  }).compile();

  await moduleRef.init();

  return moduleRef.get(DefinedToolRegistryService);
};

const evaluateAsMemberWithoutLayouts = ({
  accessPolicy,
}: {
  accessPolicy: AccessPolicy;
}): ToolAccessPolicyVerdict => {
  if (accessPolicy === ROLE_WRITE_ACCESS_POLICY) {
    return { status: 'closedToCaller' };
  }

  return accessPolicy.requiredPermissionFlags.includes(
    PermissionFlagType.LAYOUTS,
  )
    ? {
        status: 'missingPermissionFlags',
        missingPermissionFlags: [PermissionFlagType.LAYOUTS],
      }
    : { status: 'satisfied' };
};

describe('DefinedToolRegistryService', () => {
  describe('findPermissionDeniedTools', () => {
    it('should report only the tools the role lacks a permission for', async () => {
      const registry = await buildRegistry(evaluateAsMemberWithoutLayouts);

      expect(await registry.findPermissionDeniedTools(TOOL_CONTEXT)).toEqual([
        {
          name: 'build_dashboard',
          category: ToolCategory.PAGE_LAYOUT,
          missingPermissionFlags: [PermissionFlagType.LAYOUTS],
        },
      ]);
    });

    it('should not report an unknown tool or a tool closed to the caller whatever their role', async () => {
      const registry = await buildRegistry(evaluateAsMemberWithoutLayouts);

      expect(
        await registry.findPermissionDeniedTools(TOOL_CONTEXT, {
          toolNames: ['send_sms', 'rename_role', 'read_layout'],
        }),
      ).toEqual([]);
    });

    it('should report nothing when the role holds every permission', async () => {
      const registry = await buildRegistry(() => ({ status: 'satisfied' }));

      expect(await registry.findPermissionDeniedTools(TOOL_CONTEXT)).toEqual(
        [],
      );
    });
  });

  describe('execute', () => {
    const findDefinedToolOrThrow = (
      registry: DefinedToolRegistryService,
      toolName: string,
    ) => {
      const definedTool = registry.findDefinedTool(toolName);

      if (definedTool === undefined) {
        throw new Error(`${toolName} is not registered`);
      }

      return definedTool;
    };

    it('should name the missing permission instead of running the tool', async () => {
      const registry = await buildRegistry(evaluateAsMemberWithoutLayouts);

      const output = await registry.execute({
        definedTool: findDefinedToolOrThrow(registry, 'build_dashboard'),
        args: {},
        context: TOOL_CONTEXT,
      });

      expect(output).toMatchObject({
        success: false,
        message: 'Tool "build_dashboard" needs the "Layouts" permission',
      });
    });

    it('should give no reason for a tool closed to the caller whatever their role', async () => {
      const registry = await buildRegistry(evaluateAsMemberWithoutLayouts);

      const output = await registry.execute({
        definedTool: findDefinedToolOrThrow(registry, 'rename_role'),
        args: {},
        context: TOOL_CONTEXT,
      });

      expect(output).toMatchObject({
        success: false,
        message: 'Tool "rename_role" is not available',
      });
    });

    it('should run a tool the role can use', async () => {
      const registry = await buildRegistry(evaluateAsMemberWithoutLayouts);

      expect(
        await registry.execute({
          definedTool: findDefinedToolOrThrow(registry, 'read_layout'),
          args: {},
          context: TOOL_CONTEXT,
        }),
      ).toEqual({ success: true, message: 'Read' });
    });
  });
});
