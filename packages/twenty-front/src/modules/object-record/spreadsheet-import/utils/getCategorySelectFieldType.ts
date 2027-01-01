import { type SpreadsheetImportSelect } from '@/spreadsheet-import/types/SpreadsheetImportFieldType';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';

export const getCategorySelectFieldType = ({
  categories,
  getIcon,
}: {
  categories: FieldMetadataCategoryOption[];
  getIcon: (iconName?: string | null) => IconComponent;
}): SpreadsheetImportSelect => ({
  type: 'select',
  options: categories.map((category) => ({
    label: category.label,
    value: category.value,
    Icon: getIcon(category.icon),
  })),
});
