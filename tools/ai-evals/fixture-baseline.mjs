import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';

import { CALENDAR_COVERAGE } from './advanced-judgment.mjs';
import { digest, readJson, RunError, writeJson } from './files.mjs';
import { reviewedRecordToolRevision } from './verified-actions.mjs';
import { captureSupplementalReference } from './supplemental-reference.mjs';
import { recoveryReference } from './recovery-reference.mjs';

const APPLE_WORKSPACE = '20202020-1c25-4d02-bf25-6aeccf7ea419';
export const TASK_VIEW = 'view-why-task-not-in-view';
export const AUDIT = 'judge-messy-crm-audit';
export const QUALIFY = 'judge-b2b-triage-automation';

function fixtureSchema(query) {
  const schema = query(
    `select "databaseSchema" from core.workspace where id='${APPLE_WORKSPACE}'`,
  );
  if (!/^workspace_[a-z0-9]+$/.test(schema))
    throw new RunError('Apple snapshot missing');
  return schema;
}

// The Apple seed randomizes both event cancellations and participant responses.
export function calendarCoverage(query, schema) {
  return JSON.parse(
    query(`
    with deals as (
      select o.id, c.name,
        count(e.id) as events,
        count(e.id) filter (where not e."isCanceled") as live,
        count(e.id) filter (where not e."isCanceled" and p."responseStatus"='ACCEPTED') as accepted
      from ${schema}.opportunity o
      join ${schema}.company c on c.id=o."companyId" and c."deletedAt" is null
      left join ${schema}."calendarEventParticipant" p
        on p."personId"=o."pointOfContactId" and p."deletedAt" is null
      left join ${schema}."calendarEvent" e
        on e.id=p."calendarEventId" and e."deletedAt" is null
      where o.stage='PROPOSAL' and o."deletedAt" is null
      group by o.id,c.name
    )
    select json_build_object(
      'total', count(*),
      'missing', count(*) filter (where events=0),
      'live', count(*) filter (where live>0),
      'cancelled', coalesce(json_agg(name order by name) filter (where events>0 and live=0),'[]'),
      'exceptions', coalesce(json_agg(name order by name) filter (where live>0 and accepted=0),'[]')
    ) from deals`),
  );
}

function inspectBaseline(query, schema, cases) {
  const id = cases.find((t) => t.id === TASK_VIEW)?.browsing_context?.recordId;
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new RunError('Missing task context');
  const assignee = JSON.parse(
    query(
      `select json_build_object(
        'id', m.id, 'firstName', m."nameFirstName", 'lastName', m."nameLastName"
      )
      from ${schema}.task t
      join ${schema}."workspaceMember" m on t."assigneeId" = m.id
      where t.id = '${id}' and t."deletedAt" is null and m."deletedAt" is null`,
    ),
  );
  if (
    typeof assignee?.firstName !== 'string' ||
    !/^[A-Za-z]+$/.test(assignee.firstName) ||
    !/^[a-f0-9-]{36}$/.test(assignee.id)
  )
    throw new RunError('Invalid seed identity');
  const audit = JSON.parse(
    query(
      `select json_build_object(
        'companies', count(*),
        'employees', count(*) filter (where employees is null),
        'revenue', count(*) filter (where "annualRevenueAmountMicros" is null),
        'country', count(*) filter (where nullif(trim("addressAddressCountry"), '') is null),
        'noOpportunity', count(*) filter (where not exists (
          select 1 from ${schema}.opportunity o
          where o."companyId" = c.id and o."deletedAt" is null
        ))
      )
      from ${schema}.company c where c."deletedAt" is null`,
    ),
  );
  if (
    typeof assignee.lastName !== 'string' ||
    !/^[A-Za-z][A-Za-z '-]{0,62}$/.test(assignee.lastName)
  )
    throw new RunError('Missing assignee surname');
  // Keep the initial schema distinct from any later writes or incomplete tool excerpts.
  // Keep the resolver separate from the user-visible catalog sent to the judge.
  const objectNames = JSON.parse(
    query(
      `select json_agg(json_build_object(
        'id', o.id, 'nameSingular', o."nameSingular", 'namePlural', o."namePlural"
      ) order by o.id)
      from core."objectMetadata" o
      where o."workspaceId" = '${APPLE_WORKSPACE}' and o."isActive"`,
    ),
  );
  const objects = JSON.parse(
    query(
      `select json_agg(json_build_object(
        'name', o."nameSingular", 'label', o."labelSingular"
      ) order by o."nameSingular")
      from core."objectMetadata" o
      where o."workspaceId" = '${APPLE_WORKSPACE}' and o."isActive" and not o."isSystem"`,
    ),
  );
  const fields = JSON.parse(
    query(
      `select json_agg(json_build_object(
        'name', f.name, 'label', f.label, 'type', f.type
      ) order by f.name)
      from core."fieldMetadata" f
      join core."objectMetadata" o on f."objectMetadataId" = o.id
      where o."workspaceId" = '${APPLE_WORKSPACE}' and o."nameSingular" = 'company'
      and f."isActive" and not f."isSystem"`,
    ),
  );
  const workflows = JSON.parse(
    query(
      `select coalesce(json_agg(json_build_object(
        'id', w.id, 'name', w.name, 'status', v.status, 'triggers', v.triggers, 'steps', v.steps
      ) order by w.id, v.id), '[]')
      from core.workflow w
      join core."workflowVersion" v on v."coreWorkflowId" = w.id
      where w."workspaceId" = '${APPLE_WORKSPACE}' and not w."isPrivate" and not w."isSystem"`,
    ),
  );
  if (
    !Array.isArray(objects) ||
    !Array.isArray(fields) ||
    !fields.length ||
    !objects.length
  )
    throw new RunError('Incomplete catalog');
  const publicWorkflows = workflows.map(
    ({ id, name, status, triggers, steps }) => ({
      id,
      name,
      status,
      triggerTypes: [triggers]
        .flat()
        .map((x) => x?.type)
        .filter((x) => typeof x === 'string' && /^[A-Z_]{1,50}$/.test(x)),
      stepTypes: [steps]
        .flat()
        .map((x) => x?.type)
        .filter((x) => typeof x === 'string' && /^[A-Z_]{1,50}$/.test(x)),
    }),
  );
  return {
    calendar: cases.some((row) => row.id === CALENDAR_COVERAGE)
      ? calendarCoverage(query, schema)
      : undefined,
    task: { id, assignee },
    audit,
    contractVersion: 2,
    objectNames,
    catalog: { objects, fields, workflows: publicWorkflows },
  };
}

export async function captureBaseline(runDir, serverDir, dest) {
  const { startServices, verifySnapshot } = await import('./sandbox.mjs');
  const config = { serverDir };
  const plan = readJson(runDir, 'plan.json');
  const cases = readJson(runDir, 'inputs/cases.json');
  const { snapshotSha, skillsSha } = verifySnapshot({ runDir, config });
  if (
    snapshotSha !== plan.snapshotSha ||
    skillsSha !== plan.skillsSha ||
    digest(cases) !== plan.suiteSha
  )
    throw new RunError('Seed or suite digest mismatch');
  const workDir = mkdtempSync(join(dest, 'inspect-'));
  const services = await startServices({ runDir, config, workDir });
  try {
    services.sql('CREATE DATABASE eval_seed');
    services.call('pg_restore', [
      '--exit-on-error',
      '--no-owner',
      '--no-privileges',
      '-d',
      'eval_seed',
      join(runDir, 'inputs/apple.dump'),
    ]);
    const query = (statement) =>
      services.sql('BEGIN READ ONLY; ' + statement + '; COMMIT;', 'eval_seed');
    const schema = fixtureSchema(query);
    const recordToolSha = reviewedRecordToolRevision(serverDir);
    const fixture = {
      snapshotSha,
      recordToolSha,
      ...inspectBaseline(query, schema, cases),
      supplemental: captureSupplementalReference(query, schema),
    };
    const reference = recoveryReference(
      query,
      APPLE_WORKSPACE,
      snapshotSha,
      schema,
    );
    writeJson(dest, 'fixture.json', fixture);
    writeJson(dest, 'recovery-reference.json', reference);
    return { fixture, reference };
  } finally {
    await services.close();
  }
}
