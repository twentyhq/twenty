export type WidgetAccessDenialInfo = {
  type: 'object' | 'field' | 'view' | 'application' | null;
  objectName?: string;
  fieldNames?: string[];
  applicationName?: string;
};
