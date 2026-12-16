import { type JSONContent } from '@tiptap/core';
import { type ReactNode } from 'react';
import { EMAIL_TYPOGRAPHY } from 'twenty-shared/utils';
import { mappedNodeContent } from 'src/utils/email-renderer/renderers/render-node';
import {
  blockSpacing,
  type EmailNodeRenderContext,
} from 'src/utils/email-renderer/utils/block-spacing';
import { type InheritedTypography } from 'src/utils/email-renderer/utils/inherited-typography';

const CHECKED_BOX = '☑';
const UNCHECKED_BOX = '☐';

// Email clients can't run checkboxes, so each item shows its state as a box character.
export const taskList = (
  node: JSONContent,
  inherited: InheritedTypography,
  context: EmailNodeRenderContext,
): ReactNode => {
  const items = node.content ?? [];

  return (
    <table
      role="presentation"
      cellPadding="0"
      cellSpacing="0"
      style={{ borderCollapse: 'collapse', ...blockSpacing(context) }}
    >
      <tbody>
        {items.map((item, index) => {
          const itemSpacing =
            index === items.length - 1 ? '0' : EMAIL_TYPOGRAPHY.listItemSpacing;

          return (
            <tr key={index}>
              <td
                style={{
                  width: EMAIL_TYPOGRAPHY.taskCheckboxWidth,
                  verticalAlign: 'top',
                  paddingBottom: itemSpacing,
                  fontSize: EMAIL_TYPOGRAPHY.taskCheckboxFontSize,
                  lineHeight: EMAIL_TYPOGRAPHY.lineHeight,
                  color: EMAIL_TYPOGRAPHY.accentColor,
                }}
              >
                {item.attrs?.checked === true ? CHECKED_BOX : UNCHECKED_BOX}
              </td>
              <td style={{ verticalAlign: 'top', paddingBottom: itemSpacing }}>
                {mappedNodeContent(item, inherited)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
