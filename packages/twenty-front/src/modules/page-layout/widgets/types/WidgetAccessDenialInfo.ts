export type WidgetAccessDenialInfo = {
  type: 'object' | 'field' | 'view' | null;
  objectName?: string;
  fieldNames?: string[];
};
