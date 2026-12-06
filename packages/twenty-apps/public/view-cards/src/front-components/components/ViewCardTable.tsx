import styled from '@emotion/styled';
import { useLocale, useTranslate } from 'twenty-sdk/front-component';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { ViewCardTableCellValue } from 'src/front-components/components/ViewCardTableCellValue';
import { type ViewCardData } from 'src/front-components/types/view-card-data.type';
import { getIntlLocale } from 'src/front-components/utils/get-intl-locale.util';

type ViewCardTableProps = {
  data: ViewCardData;
};

const StyledTableScroller = styled.div`
  overflow-x: auto;
`;

const StyledTable = styled.table`
  border-collapse: collapse;
  min-width: 100%;
  table-layout: fixed;
`;

const StyledHeaderCell = styled.th`
  border-bottom: 1px solid ${() => themeCssVariables.border.color.light};
  color: ${() => themeCssVariables.font.color.tertiary};
  font-weight: ${() => themeCssVariables.font.weight.medium};
  height: ${() => themeCssVariables.spacing[8]};
  padding: 0 ${() => themeCssVariables.spacing[2]};
  text-align: left;
`;

const StyledCell = styled.td`
  border-bottom: 1px solid ${() => themeCssVariables.border.color.light};
  height: ${() => themeCssVariables.spacing[8]};
  max-width: 0;
  overflow: hidden;
  padding: 0 ${() => themeCssVariables.spacing[2]};

  tr:last-of-type > & {
    border-bottom: none;
  }
`;

const StyledCellContent = styled.div`
  align-items: center;
  display: flex;
  min-width: 0;
`;

const StyledEmptyCell = styled.td`
  color: ${() => themeCssVariables.font.color.tertiary};
  height: ${() => themeCssVariables.spacing[8]};
  padding: 0 ${() => themeCssVariables.spacing[2]};
`;

export const ViewCardTable = ({ data }: ViewCardTableProps) => {
  const { t } = useTranslate();
  const locale = getIntlLocale(useLocale());
  const tableWidth = data.columns.reduce(
    (width, column) => width + column.width,
    0,
  );

  return (
    <StyledTableScroller>
      <StyledTable style={{ width: tableWidth }}>
        <colgroup>
          {data.columns.map((column) => (
            <col key={column.field.id} style={{ width: column.width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {data.columns.map((column) => (
              <StyledHeaderCell key={column.field.id} scope="col">
                <OverflowingTextWithTooltip text={column.field.label} />
              </StyledHeaderCell>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.records.length === 0 && (
            <tr>
              <StyledEmptyCell colSpan={data.columns.length}>
                {t('No records')}
              </StyledEmptyCell>
            </tr>
          )}
          {data.records.map((record) => (
            <tr key={record.id}>
              {data.columns.map((column) => (
                <StyledCell key={column.field.id}>
                  <StyledCellContent>
                    <ViewCardTableCellValue
                      column={column}
                      record={record}
                      objectNameSingular={data.objectNameSingular}
                      locale={locale}
                    />
                  </StyledCellContent>
                </StyledCell>
              ))}
            </tr>
          ))}
        </tbody>
      </StyledTable>
    </StyledTableScroller>
  );
};
