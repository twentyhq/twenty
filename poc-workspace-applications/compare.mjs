// Compares what Sales and Support own in A and B by name, never by identifier.
import { execFileSync } from 'node:child_process';
const sql = (workspace) => `
with app as (select id, name from core.application where "workspaceId"='${workspace}' and name in ('Sales','Support'))
select 'object '||app.name||' '||o."nameSingular" from core."objectMetadata" o join app on app.id=o."applicationId"
union all select 'field '||app.name||' '||o."nameSingular"||'.'||f.name||' '||f.type||coalesce(' -> '||t."nameSingular",'') from core."fieldMetadata" f join app on app.id=f."applicationId" join core."objectMetadata" o on o.id=f."objectMetadataId" left join core."objectMetadata" t on t.id=f."relationTargetObjectMetadataId"
union all select 'view '||app.name||' '||o."nameSingular"||' '||v.name||' '||v.type from core.view v join app on app.id=v."applicationId" join core."objectMetadata" o on o.id=v."objectMetadataId"
union all select 'viewField '||app.name||' '||v.name||' '||f.name||' '||vf.position from core."viewField" vf join app on app.id=vf."applicationId" join core.view v on v.id=vf."viewId" join core."fieldMetadata" f on f.id=vf."fieldMetadataId"
union all select 'navigation '||app.name||' '||coalesce(o."nameSingular",'-') from core."navigationMenuItem" n join app on app.id=n."applicationId" left join core."objectMetadata" o on o.id=n."targetObjectMetadataId"
union all select 'layout '||app.name||' '||p.name from core."pageLayout" p join app on app.id=p."applicationId"
order by 1`;
const rows = (workspace) =>
  execFileSync('psql', [process.env.PG_DATABASE_URL, '-Atc', sql(workspace)]).toString().trim().split('\n');
const [a, b] = [rows(process.env.WORKSPACE_A), rows(process.env.WORKSPACE_B)];
const count = (list, row) => list.filter((entry) => entry === row).length;
const differences = [...new Set([...a, ...b])].filter((row) => count(a, row) !== count(b, row));
console.log(`A owns ${a.length} rows, B owns ${b.length} rows, ${differences.length} differences`);
differences.forEach((row) => console.log(`  A×${count(a, row)} B×${count(b, row)}  ${row}`));
