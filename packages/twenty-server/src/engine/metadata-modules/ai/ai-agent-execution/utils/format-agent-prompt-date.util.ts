export const formatAgentPromptDate = ({
  date,
  timeZone,
}: {
  date: Date;
  timeZone: string | undefined;
}): string =>
  new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
