import { getViewBarFilterDropdownId } from '@/views/utils/getViewBarFilterDropdownId';

export const getViewBarAddFilterDropdownId = (viewBarId: string) =>
  `${getViewBarFilterDropdownId(viewBarId)}-add-filter`;
