import { type JSONContent } from '@tiptap/core';
import { type ReactNode } from 'react';
import { EMAIL_TYPOGRAPHY, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { mappedNodeContent } from 'src/utils/email-renderer/renderers/render-node';
import {
  blockSpacing,
  type EmailNodeRenderContext,
} from 'src/utils/email-renderer/utils/block-spacing';
import { type InheritedTypography } from 'src/utils/email-renderer/utils/inherited-typography';

const getSpan = (value: unknown) =>
  typeof value === 'number' && value > 1 ? value : undefined;

export const table = (
  node: JSONContent,
  inherited: InheritedTypography,
  context: EmailNodeRenderContext,
): ReactNode => (
  <table
    cellPadding="0"
    cellSpacing="0"
    style={{
      width: '100%',
      borderCollapse: 'collapse',
      ...blockSpacing(context),
    }}
  >
    <tbody>
      {(node.content ?? []).map((row, rowIndex) => (
        <tr key={rowIndex}>
          {(row.content ?? []).map((cell, cellIndex) => {
            const isHeader = cell.type === TIPTAP_NODE_TYPES.TABLE_HEADER;
            const CellTag = isHeader ? 'th' : 'td';
            const cellTypography = isHeader
              ? { ...inherited, fontWeight: EMAIL_TYPOGRAPHY.headingFontWeight }
              : inherited;

            return (
              <CellTag
                key={cellIndex}
                colSpan={getSpan(cell.attrs?.colspan)}
                rowSpan={getSpan(cell.attrs?.rowspan)}
                style={{
                  border: `1px solid ${EMAIL_TYPOGRAPHY.tableBorderColor}`,
                  padding: EMAIL_TYPOGRAPHY.tableCellPadding,
                  textAlign: 'left',
                  verticalAlign: 'top',
                  ...cellTypography,
                }}
              >
                {mappedNodeContent(cell, cellTypography)}
              </CellTag>
            );
          })}
        </tr>
      ))}
    </tbody>
  </table>
);
