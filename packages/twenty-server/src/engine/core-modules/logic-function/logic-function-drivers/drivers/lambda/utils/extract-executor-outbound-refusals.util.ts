import { EXECUTOR_OUTBOUND_REFUSALS_LOG_PREFIX } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type ExecutorOutboundRefusals } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/executor-outbound-refusals.type';
import { executorOutboundRefusalsSchema } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/zod-schemas/executor-outbound-refusals.zod-schema';

const isReportLine = (line: string) =>
  line.startsWith(EXECUTOR_OUTBOUND_REFUSALS_LOG_PREFIX);

// Logs only: app code printing the prefix can at worst skew its own report.
const parseReportLine = (
  reportLine: string | undefined,
): ExecutorOutboundRefusals | null => {
  if (reportLine === undefined) {
    return null;
  }

  try {
    const parsedReport = executorOutboundRefusalsSchema.safeParse(
      JSON.parse(
        reportLine.slice(EXECUTOR_OUTBOUND_REFUSALS_LOG_PREFIX.length),
      ),
    );

    return parsedReport.success ? parsedReport.data : null;
  } catch {
    return null;
  }
};

export const extractExecutorOutboundRefusals = (
  logs: string,
): {
  logs: string;
  outboundRefusals: ExecutorOutboundRefusals | null;
} => {
  const lines = logs.split('\n');
  const reportLines = lines.filter(isReportLine);

  if (reportLines.length === 0) {
    return { logs, outboundRefusals: null };
  }

  return {
    logs: lines
      .filter((line) => !isReportLine(line))
      .join('\n')
      .trim(),
    outboundRefusals: parseReportLine(reportLines[reportLines.length - 1]),
  };
};
