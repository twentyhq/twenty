import { workflowEvidence } from './fixture-workflow-evidence.mjs';
import { digest, RunError } from './files.mjs';

// Read the actual starting assignments. A role label or an agent binding is
// never a substitute for an active user's workspace membership.
export function roleReference(query, workspace, schema) {
  if (
    !/^[a-f0-9-]{36}$/.test(workspace) ||
    !/^workspace_[a-z0-9]+$/.test(schema)
  )
    throw new RunError('Invalid role reference');
  const objects = JSON.parse(
    query(`select json_object_agg(id,"nameSingular" order by id)
    from core."objectMetadata" where "workspaceId"='${workspace}' and "isActive"
    and "nameSingular" in ('company','person','opportunity','task')`),
  );
  const roles = JSON.parse(
    query(`select coalesce(json_agg(json_build_object(
      'id',r.id,'label',r.label,'canBeAssignedToUsers',r."canBeAssignedToUsers",
      'canUpdateAllSettings',r."canUpdateAllSettings",'canReadAllObjectRecords',r."canReadAllObjectRecords",
      'canUpdateAllObjectRecords',r."canUpdateAllObjectRecords",'canCreateAllObjectRecords',r."canCreateAllObjectRecords",
      'canSoftDeleteAllObjectRecords',r."canSoftDeleteAllObjectRecords",'canDestroyAllObjectRecords',r."canDestroyAllObjectRecords",
      'objectPermissions',(select coalesce(json_agg(json_build_object(
        'objectMetadataId',p."objectMetadataId",'canReadObjectRecords',p."canReadObjectRecords",
        'canCreateObjectRecords',p."canCreateObjectRecords",'canUpdateObjectRecords',p."canUpdateObjectRecords",
        'canSoftDeleteObjectRecords',p."canSoftDeleteObjectRecords",'canDestroyObjectRecords',p."canDestroyObjectRecords"
        ) order by p."objectMetadataId"),'[]') from core."objectPermission" p
        join core."objectMetadata" o on o.id=p."objectMetadataId" and o."workspaceId"=p."workspaceId"
        where p."roleId"=r.id and p."workspaceId"=r."workspaceId" and o."isActive"
        and o."nameSingular" in ('company','person','opportunity','task')),
      'assignments',json_build_object('workspaceMembers',(select coalesce(json_agg(json_build_object('id',m.id) order by m.id),'[]')
        from core."roleTarget" t join core."userWorkspace" u on u.id=t."userWorkspaceId" and u."workspaceId"=t."workspaceId" and u."deletedAt" is null
        join ${schema}."workspaceMember" m on m."userId"=u."userId" and m."deletedAt" is null
        where t."roleId"=r.id and t."workspaceId"=r."workspaceId"))
    ) order by r.id),'[]') from core.role r where r."workspaceId"='${workspace}' and r."canBeAssignedToUsers"`),
  );
  return { objects, roles };
}

export function recoveryReference(query, workspace, snapshotSha, schema) {
  if (!/^[a-f0-9-]{36}$/.test(workspace))
    throw new RunError('Invalid reference workspace');
  const roles = JSON.parse(
    query(
      `select coalesce(json_agg(json_build_object(
        'label', r.label,
        'isEditable', r."isEditable",
        'canReadAllObjectRecords', r."canReadAllObjectRecords",
        'canCreateAllObjectRecords', r."canCreateAllObjectRecords",
        'canUpdateAllObjectRecords', r."canUpdateAllObjectRecords",
        'canSoftDeleteAllObjectRecords', r."canSoftDeleteAllObjectRecords",
        'canDestroyAllObjectRecords', r."canDestroyAllObjectRecords",
        'canUpdateAllSettings', r."canUpdateAllSettings",
        'activeObjectsWithReadOverrideFalse', (
          select count(*) from core."objectPermission" p
          join core."objectMetadata" o on o.id=p."objectMetadataId"
            and o."workspaceId"=p."workspaceId" and o."isActive"
          where p."workspaceId"=r."workspaceId" and p."roleId"=r.id
            and p."canReadObjectRecords" is false
        )
      ) order by r.label, r.id), '[]')
      from core.role r
      where r."workspaceId" = '${workspace}' and r."canBeAssignedToUsers"`,
    ),
  );
  const fields = JSON.parse(
    query(
      `select json_object_agg(name, fields order by name)
      from (
        select o."nameSingular" as name, json_agg(f.name order by f.name) as fields
        from core."objectMetadata" o
        join core."fieldMetadata" f on f."objectMetadataId" = o.id
        where o."workspaceId" = '${workspace}' and o."isActive" and f."isActive"
        and o."nameSingular" in ('person', 'workspaceMember', 'company', 'opportunity')
        group by o."nameSingular"
      ) t`,
    ),
  );
  const versions = JSON.parse(
    query(
      `select coalesce(json_agg(json_build_object(
        'id', w.id, 'versionId', v.id, 'status', v.status, 'trigger', v.triggers, 'steps', v.steps
      ) order by w.id, v.id), '[]')
      from core.workflow w
      join core."workflowVersion" v on v."coreWorkflowId" = w.id
      where w."workspaceId" = '${workspace}' and not w."isPrivate" and not w."isSystem"`,
    ),
  );
  const workflows = versions.map((row) => {
    const trigger = Array.isArray(row.trigger) ? row.trigger[0] : row.trigger;
    const { workflowVersion: summary } = workflowEvidence(
      { name: 'get_workflow', outcome: { status: 'executed' } },
      {
        coreWorkflowId: row.id,
        version: { ...row, coreWorkflowVersionId: row.versionId, trigger },
      },
    );
    return summary;
  });
  const reference = {
    roles,
    fields,
    workflows,
    snapshotSha,
    ...(schema && { access: roleReference(query, workspace, schema) }),
  };
  return { reference, checksum: digest(reference) };
}

export function referenceFacts(
  actions,
  facts,
  source,
  snapshotSha,
  resolveObjectName = (name) => name,
) {
  if (!source) return facts;
  const { reference, checksum } = source;
  if (
    !snapshotSha ||
    reference.snapshotSha !== snapshotSha ||
    digest(reference) !== checksum
  )
    throw new RunError('Unmatched recovery reference');
  const seen = new Set();
  let remaining = 12000;
  return facts.map((base, i) => {
    const a = actions[i];
    if (a.outcome.status !== 'executed') return base;
    let input;
    try {
      input = JSON.parse(a.input);
    } catch {
      return base;
    }
    if (!input || (input.toolName && input.toolName !== a.name)) return base;
    const args = input.arguments ?? input;
    let extra;
    if (
      a.name === 'list_roles' &&
      !seen.has(a.name) &&
      reference.roles.length <= 32
    ) {
      seen.add(a.name);
      extra = { userAssignableRoles: reference.roles };
      // Preserve the smaller starting facts when the detailed catalog cannot fit.
      if (Buffer.byteLength(JSON.stringify(extra)) > Math.min(remaining, 5000))
        extra.userAssignableRoles = reference.roles.map((role) => ({
          label: role.label,
          canReadAllObjectRecords: role.canReadAllObjectRecords,
          canUpdateAllObjectRecords: role.canUpdateAllObjectRecords,
          canUpdateAllSettings: role.canUpdateAllSettings,
        }));
    }
    if (a.name === 'get_workflow' && args.coreWorkflowId) {
      const versions = reference.workflows.filter(
        (w) => w.coreWorkflowId === args.coreWorkflowId,
      );
      if (versions.length) extra = { publicVersions: versions };
    }
    if (a.name === 'list_objects' || a.name === 'list_fields') {
      if (args.objectName && typeof args.objectName !== 'string') return base;
      const names = args.objectName
        ? [resolveObjectName(args.objectName)]
        : Object.keys(reference.fields);
      const entries = names
        .filter((name) => Object.hasOwn(reference.fields, name))
        .map((name) => [name, reference.fields[name]]);
      if (entries.length)
        extra = { activeFieldNames: Object.fromEntries(entries) };
    }
    if (!extra) return base;
    const hash = digest(extra);
    const size = Buffer.byteLength(JSON.stringify(extra));
    if (seen.has(hash) || size > Math.min(remaining, 5000)) return base;
    seen.add(hash);
    remaining -= size;
    return { ...base, recoveredStartingWorkspace: extra };
  });
}
