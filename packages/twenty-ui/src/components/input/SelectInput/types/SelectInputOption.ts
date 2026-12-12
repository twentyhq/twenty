export type SelectInputOption<TValue extends string = string> = {
  value: TValue;
  label: string;
  disabled?: boolean;
};
