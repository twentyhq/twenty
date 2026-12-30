import { type RoleManifest } from 'twenty-shared/application';
import { ToolCategory } from 'twenty-shared/ai';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { ROLE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-write-access-policy.constant';
import { ApplicationGrantRoleEditService } from 'src/engine/metadata-modules/role/services/application-grant-role-edit.service';
import { RoleService } from 'src/engine/metadata-modules/role/role.service';
import {
  saveRoleInputSchema,
  type SaveRoleInput,
} from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import {
  RoleToolDocumentService,
  type RoleToolDocuments,
} from 'src/engine/metadata-modules/role/tools/services/role-tool-document.service';
import { applySaveRoleInputOrThrow } from 'src/engine/metadata-modules/role/tools/utils/apply-save-role-input-or-throw.util';
import { describeRoles } from 'src/engine/metadata-modules/role/tools/utils/describe-roles.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';

@DefineTool({
  name: 'save_role',
  isDestructive: true,
  category: ToolCategory.ROLE,
  accessPolicy: ROLE_WRITE_ACCESS_POLICY,
  description: `Create a role, or change anything about an existing one, in one call: record access, field access, row-level rules, settings and tools, and which apps it can use.

Only what you send changes. Everything left out is kept: other objects, other fields, other permission flags, other apps. The one exception is "rules" on an object, which is the full list of its rules.
All or nothing: if any part is invalid, nothing is saved and the error lists everything to fix, with the path of each value.

Examples:
- Create a role that reads everything and edits only companies: { "label": "Support", "canReadAllRecords": true, "objects": [{ "objectName": "company", "canUpdateAllRecords": true }] }
- Hide a field: { "id": "<role id>", "objects": [{ "objectName": "person", "fields": [{ "fieldName": "phones", "access": "HIDDEN" }] }] }
- Only see and edit their own opportunities: { "id": "<role id>", "objects": [{ "objectName": "opportunity", "canReadAllRecords": false, "canUpdateAllRecords": false, "canSoftDeleteAllRecords": false, "canDestroyAllRecords": false, "rules": [{ "canReadRecords": true, "canUpdateRecords": true, "predicates": [{ "fieldName": "owner", "operand": "IS", "workspaceMemberFieldName": "id" }] }] }] }
- Let a role use one app: { "id": "<role id>", "applications": [{ "applicationName": "Exa", "canAccessApplication": true }] }

Access to update, create or delete an object needs access to read it. Several rules on one object add up: a record is open when any of them matches.
Returns the role as saved, in the same shape. Changes to rules are applied to records in the background; check_record_access shows the result for one member.
Roles with isEditable=false, like Admin, cannot be changed.`,
})
export class SaveRoleTool extends BaseTool<typeof saveRoleInputSchema> {
  readonly inputSchema = saveRoleInputSchema;

  constructor(
    private readonly roleService: RoleService,
    private readonly roleToolDocumentService: RoleToolDocumentService,
    private readonly rolePermissionsService: RolePermissionsService,
    private readonly applicationGrantRoleEditService: ApplicationGrantRoleEditService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof saveRoleInputSchema>): Promise<ToolOutput> {
    assertIsDefinedOrThrow(authContext);

    const documents = await this.roleToolDocumentService.load(workspaceId);

    const roleManifest = applySaveRoleInputOrThrow({
      input,
      roleManifest: this.findStoredOrNewRoleManifestOrThrow({
        input,
        documents,
      }),
      flatEntityMaps: documents.flatEntityMaps,
    });

    await this.applicationGrantRoleEditService.assertCanEditRoleOrThrow({
      workspace: authContext.workspace,
      authContext,
      roleUniversalIdentifier: roleManifest.universalIdentifier,
    });

    const savedRole = await this.roleService.saveRole({
      workspaceId,
      roleManifest,
      actingRoleIds: await this.rolePermissionsService.findRoleIds({
        authContext,
      }),
    });

    const { flatRoles, toDetails } =
      await this.roleToolDocumentService.load(workspaceId);

    return {
      success: true,
      message: `Role "${savedRole.label}" ${isDefined(input.id) ? 'updated' : 'created'}`,
      result: toDetails(
        this.findFlatRoleOrThrow({ id: savedRole.id, flatRoles }),
      ),
    };
  }

  private findStoredOrNewRoleManifestOrThrow({
    input: { id, label },
    documents: { flatRoles, toManifest },
  }: {
    input: Pick<SaveRoleInput, 'id' | 'label'>;
    documents: RoleToolDocuments;
  }): RoleManifest {
    const flatRoleWithLabel = flatRoles.find((role) => role.label === label);

    if (isDefined(flatRoleWithLabel) && flatRoleWithLabel.id !== id) {
      throw new PermissionsException(
        `A role named "${label}" already exists. To change it, send its id: ${flatRoleWithLabel.id}. Otherwise choose another label.`,
        PermissionsExceptionCode.ROLE_LABEL_ALREADY_EXISTS,
      );
    }

    if (isDefined(id)) {
      return toManifest(this.findFlatRoleOrThrow({ id, flatRoles }));
    }

    if (!isDefined(label)) {
      throw new PermissionsException(
        `Send a label to create a role, or the id of the role to change. Roles: ${describeRoles(flatRoles)}.`,
        PermissionsExceptionCode.INVALID_ARG,
      );
    }

    return {
      universalIdentifier: v4(),
      label,
      recordsPermissions: { objects: [] },
    };
  }

  private findFlatRoleOrThrow({
    id,
    flatRoles,
  }: {
    id: string;
    flatRoles: FlatRole[];
  }): FlatRole {
    const flatRole = flatRoles.find((candidate) => candidate.id === id);

    if (!isDefined(flatRole)) {
      throw new PermissionsException(
        `No role has the id ${id}. Roles: ${describeRoles(flatRoles)}.`,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
      );
    }

    if (!flatRole.isEditable) {
      throw new PermissionsException(
        `"${flatRole.label}" is not editable. Roles you can change: ${describeRoles(flatRoles.filter(({ isEditable }) => isEditable))}.`,
        PermissionsExceptionCode.ROLE_NOT_EDITABLE,
      );
    }

    return flatRole;
  }
}
