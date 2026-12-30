import { EXECUTOR_SOCKET_USAGE_LOG_PREFIX } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type ExecutorSocketUsage } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/executor-socket-usage.type';
import { executorSocketUsageSchema } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/zod-schemas/executor-socket-usage.zod-schema';

const parseSocketUsage = (line: string): ExecutorSocketUsage | null => {
  try {
    const parsedSocketUsage = executorSocketUsageSchema.safeParse(
      JSON.parse(line.slice(EXECUTOR_SOCKET_USAGE_LOG_PREFIX.length)),
    );

    return parsedSocketUsage.success ? parsedSocketUsage.data : null;
  } catch {
    return null;
  }
};

// Telemetry only: app code printing the prefix can at worst skew its own counts.
export const extractExecutorSocketUsage = (
  logs: string,
): { logs: string; socketUsage: ExecutorSocketUsage | null } => {
  const lines = logs.split('\n');
  const socketUsageLines = lines.filter((line) =>
    line.startsWith(EXECUTOR_SOCKET_USAGE_LOG_PREFIX),
  );

  if (socketUsageLines.length === 0) {
    return { logs, socketUsage: null };
  }

  return {
    logs: lines
      .filter((line) => !line.startsWith(EXECUTOR_SOCKET_USAGE_LOG_PREFIX))
      .join('\n')
      .trim(),
    socketUsage: parseSocketUsage(
      socketUsageLines[socketUsageLines.length - 1],
    ),
  };
};
