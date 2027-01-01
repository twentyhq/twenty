import { type MultiItemFieldInputSpacing } from '@/object-record/record-field/ui/meta-types/input/types/MultiItemFieldInputSpacing';
import { type ReactNode, type RefObject } from 'react';

// Secondary value edited next to the item text: a category or a link label
export type MultiItemDetail = string | null;

export type MultiItemInputRenderParams = {
  ref: RefObject<HTMLInputElement | null>;
  autoFocus: boolean;
  spacing: MultiItemFieldInputSpacing;
  hasBorder: boolean;
  hasError: boolean;
  shouldPreventTabNavigation: boolean;
  value: string;
  detail: MultiItemDetail;
  categoryDropdownId: string;
  onChange: (value: string) => void;
  onDetailChange: (detail: MultiItemDetail) => void;
  onEnter: () => void;
  onEscape?: () => void;
  onBlur?: () => void;
};

export type MultiItemMenuItemRenderParams<TItem> = {
  item: TItem;
  dropdownId: string;
  showPrimaryIcon: boolean;
  showSetAsPrimaryButton: boolean;
  onEdit: () => void;
  onSetAsPrimary: () => void;
  onDelete: () => void;
};

export type MultiItemInputConfig<TItem> = {
  getItemText: (item: TItem) => string;
  getItemDetail?: (item?: TItem) => MultiItemDetail;
  formatInput: (params: {
    input: string;
    existingItem?: TItem;
    detail: MultiItemDetail;
    isEditingItemInPlace: boolean;
  }) => TItem;
  validateInput?: (input: string) => { isValid: boolean; errorMessage: string };
  renderInput: (params: MultiItemInputRenderParams) => ReactNode;
  renderInPlaceInput?: (
    params: MultiItemInputRenderParams & { saveButton: ReactNode },
  ) => ReactNode;
  renderItem: (params: MultiItemMenuItemRenderParams<TItem>) => ReactNode;
};
