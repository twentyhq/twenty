export const getPrefixedEmailSubject = ({
  subject,
  prefix,
}: {
  subject: string;
  prefix: string;
}): string => (subject.startsWith(prefix) ? subject : `${prefix}${subject}`);
