import { type FieldMetadataType, type RelationType } from '@/types';

export type JunctionRelation = {
  type: RelationType;
  sourceFieldMetadata: { id: string };
  targetFieldMetadata: { id: string };
  sourceObjectMetadata: { id: string };
  targetObjectMetadata: { id: string };
};

export type JunctionField = {
  id: string;
  type: FieldMetadataType;
  settings?: unknown;
  relation?: JunctionRelation | null;
  morphRelations?: JunctionRelation[] | null;
};

export type JunctionObject = {
  id: string;
  labelIdentifierFieldMetadataId: string | null;
  fields: JunctionField[];
};

export type JunctionConfig<TObject extends JunctionObject> =
  | {
      junctionObjectMetadata: TObject;
      targetFields: TObject['fields'];
      sourceField?: TObject['fields'][number];
      isMorphRelation: boolean;
      isValid: true;
    }
  | {
      junctionObjectMetadata: TObject;
      targetFields: [];
      sourceField?: never;
      isMorphRelation: false;
      isValid: false;
    };
