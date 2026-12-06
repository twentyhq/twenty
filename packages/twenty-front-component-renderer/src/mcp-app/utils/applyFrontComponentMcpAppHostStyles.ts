import {
  applyHostFonts,
  applyHostStyleVariables,
  type McpUiHostContext,
} from '@modelcontextprotocol/ext-apps';
import { isDefined } from 'twenty-shared/utils';

export const applyFrontComponentMcpAppHostStyles = (
  hostContext: Pick<McpUiHostContext, 'styles'> | undefined,
): void => {
  const styles = hostContext?.styles;

  if (isDefined(styles?.variables)) {
    applyHostStyleVariables(styles.variables);
  }

  if (isDefined(styles?.css?.fonts)) {
    applyHostFonts(styles.css.fonts);
  }
};
