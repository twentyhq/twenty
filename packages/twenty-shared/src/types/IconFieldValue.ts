import { type TagColor } from './TagColor';

export type IconFieldValue = {
  iconName: string | null;
  iconColor: TagColor | null;
  emoji: string | null;
  backgroundColor: TagColor | null;
  files:
    | {
        fileId: string;
        label: string;
        extension?: string;
        url?: string;
      }[]
    | null;
};
