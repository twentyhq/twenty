import { formatToolingDiagnostic } from '@/app/format-tooling-diagnostic';
import { type ToolingDiagnostic } from '@/app/types/tooling-result.type';
import { type CommandContext } from '@/catalog/types/command-context.type';

export const reportToolingDiagnostics = ({
  diagnostics,
  context: { output, outputMode },
}: {
  diagnostics: ToolingDiagnostic[];
  context: Pick<CommandContext, 'output' | 'outputMode'>;
}) => {
  if (outputMode !== 'human') {
    return;
  }

  for (const diagnostic of diagnostics) {
    output.progress({ message: formatToolingDiagnostic(diagnostic) });
  }
};
