select left(i."workspaceId"::text,8) ws, a.name app, o."nameSingular" obj, i.name, i."isUnique", i."universalIdentifier", string_agg(f.name, ',' order by x."order") fields
from core."indexMetadata" i join core.application a on a.id=i."applicationId" join core."objectMetadata" o on o.id=i."objectMetadataId"
left join core."indexFieldMetadata" x on x."indexMetadataId"=i.id left join core."fieldMetadata" f on f.id=x."fieldMetadataId"
where a.name in ('Sales','Support') group by 1,2,3,4,5,6 order by 1,2,3,4
