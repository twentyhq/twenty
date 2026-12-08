import {
  type PageLayoutFilterDefaultValueInput,
  type UpdatePageLayoutFilterBindingInput,
  type UpdatePageLayoutFilterInput,
} from '~/generated-metadata/graphql';

export type DraftPageLayoutFilter = {
  input: UpdatePageLayoutFilterInput;
  bindings: UpdatePageLayoutFilterBindingInput[];
  defaultValue: PageLayoutFilterDefaultValueInput | null;
  icon: string | null;
  hasChanges: boolean;
};
