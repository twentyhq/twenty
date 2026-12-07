import { type ThemeColor } from '@ui/theme';

export type GraphColorScheme = {
  name: ThemeColor;
  solid: string;
  variations: [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
};
