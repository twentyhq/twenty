\pset footer off
\set w '''20202020-1c25-4d02-bf25-6aeccf7ea419'''
\echo == rows per application, by metadata table (objects deal, ticket, memo)
with o as (select id, "nameSingular" from core."objectMetadata" where "workspaceId" = :w and "nameSingular" in ('deal','ticket','memo'))
select "nameSingular" obj, kind, app.name application, count(*), string_agg(label, ', ' order by label) as names from (
 select o."nameSingular", '1 object' kind, x."applicationId", x."nameSingular"::text label from o join core."objectMetadata" x on x.id=o.id
 union all select o."nameSingular", '2 field', f."applicationId", f.name from o join core."fieldMetadata" f on f."objectMetadataId"=o.id
 union all select o."nameSingular", '3 index', i."applicationId", left(i.name,12) from o join core."indexMetadata" i on i."objectMetadataId"=o.id
 union all select o."nameSingular", '4 view', v."applicationId", coalesce(v.name,'')||'/'||v.type||'/'||coalesce(v.key::text,'-') from o join core.view v on v."objectMetadataId"=o.id
 union all select o."nameSingular", '5 viewField', vf."applicationId", f.name from o join core.view v on v."objectMetadataId"=o.id join core."viewField" vf on vf."viewId"=v.id join core."fieldMetadata" f on f.id=vf."fieldMetadataId"
 union all select o."nameSingular", '6 pageLayout', p."applicationId", p.name from o join core."pageLayout" p on p."objectMetadataId"=o.id
 union all select o."nameSingular", '7 pageLayoutTab', t."applicationId", t.title from o join core."pageLayout" p on p."objectMetadataId"=o.id join core."pageLayoutTab" t on t."pageLayoutId"=p.id
 union all select o."nameSingular", '8 navigationMenuItem', n."applicationId", n.type::text from o join core."navigationMenuItem" n on n."targetObjectMetadataId"=o.id
) r join core.application app on app.id=r."applicationId" group by 1,2,3 order by 1,2,3;
\echo == role granted to each application
select a.name, r.label, r."canUpdateAllSettings", r."canUpdateAllObjectRecords" from core.application a left join core."roleTarget" rt on rt."targetApplicationId"=a.id left join core.role r on r.id=rt."roleId" where a."workspaceId"= :w and a.name in ('Custom','Sales','Support');
