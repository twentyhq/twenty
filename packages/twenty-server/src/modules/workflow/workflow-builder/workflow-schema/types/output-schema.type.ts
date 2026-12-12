import { type InputSchemaPropertyType } from 'src/modules/workflow/workflow-builder/workflow-schema/types/input-schema.type';

export type Leaf = {
  isLeaf: true;
  type?: InputSchemaPropertyType;
  icon?: string;
  label?: string;
  description?: string;
  // oxlint-disable-next-line typescript/no-explicit-any
  value: any;
  isCompositeSubField?: boolean;
  recordObjectMetadataId?: string;
};

export type Node = {
  isLeaf: false;
  type?: InputSchemaPropertyType;
  icon?: string;
  label?: string;
  description?: string;
  value: OutputSchema;
};

export type BaseOutputSchema = Record<string, Leaf | Node>;

export type FieldOutputSchema =
  | ((Leaf | Node) & {
      fieldMetadataId: string;
    })
  | RecordOutputSchema;

export type RecordOutputSchema = {
  object: {
    fieldIdName: string;
    objectMetadataId: string;
  } & Leaf;
  fields: Record<string, FieldOutputSchema>;
  _outputSchemaType: 'RECORD';
};

export type OutputSchema = BaseOutputSchema | RecordOutputSchema;
