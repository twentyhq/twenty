export const formatInternalTarget = ({
  hostname,
  port,
}: {
  hostname: string;
  port: number;
}): string => `${hostname}:${port}`;
