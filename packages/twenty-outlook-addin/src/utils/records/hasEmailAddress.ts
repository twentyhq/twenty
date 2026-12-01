import { readEmails } from './readEmails';

// The database filters are substring matches, so every result is checked for the exact address
export const hasEmailAddress = ({
  record,
  emailAddress,
}: {
  record: Record<string, unknown>;
  emailAddress: string;
}): boolean => {
  const expectedAddress = emailAddress.trim().toLowerCase();

  return readEmails(record.emails).some(
    (address) => address.trim().toLowerCase() === expectedAddress,
  );
};
