# People Data Labs: self-hosting setup

This guide is for Twenty **server admins**. It covers the People Data Labs API
key the app needs and how IP enrichment is used.

## Server variables

Set this on the application registration after installing (**Settings →
Applications → People Data Labs → Application registration**, admin only):

| Server variable | Required | Purpose |
|---|---|---|
| `PDL_API_KEY` | Yes | People Data Labs API key used for person, company and IP enrichment. |

If the key is missing, or People Data Labs rejects it or the account is out of
credits, enrichment fails with *"People Data Labs enrichment is unavailable.
Contact your workspace admin."*

## IP enrichment

**Enrich IP** identifies the company behind an IPv4 or IPv6 address with PDL's
[IP Enrichment API](https://docs.peopledatalabs.com/docs/ip-enrichment-api). It
returns the company and writes nothing to your records. It identifies an
organization, never a person.

| Where | How |
|---|---|
| Workflow | Add the **Enrich IP** step, then use the returned company website to find or create the Company. |
| AI chat | The **IP enrichment** skill and its `app_enrich_ip` tool. |
| API | `POST /s/people-data-labs/enrich-ip` with a Twenty API key and a JSON body `{ "ip": "72.212.42.169" }`. |

**Minimum confidence** (`very high`, `high`, `moderate`, `low`, `very low`) is
optional: only matches at least that confident are returned and billed.

| Status | Meaning | Billed |
|---|---|---|
| `MATCHED` | A company was found. | Yes |
| `NOT_FOUND` | No company for this address. Residential, mobile and VPN addresses usually end here. | No |
| `SKIPPED` | PDL does not enrich this address (hosting provider, proxy, Tor, relay or service). | No |
| `ERROR` | Invalid input, or PDL is unavailable. | No |
