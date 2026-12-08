import { type JunctionRelation } from './JunctionMetadata';
import { isDefined } from '@/utils/validation/isDefined';

export const getFieldRelations = <
  TRelation extends JunctionRelation,
>(fieldMetadataItem: {
  relation?: TRelation | null;
  morphRelations?: TRelation[] | null;
}) => [
  ...(isDefined(fieldMetadataItem.relation)
    ? [fieldMetadataItem.relation]
    : []),
  ...(fieldMetadataItem.morphRelations ?? []),
];
