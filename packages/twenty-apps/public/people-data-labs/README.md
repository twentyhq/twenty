# People Data Labs

**Turn a name into a full profile — enrich any Person or Company in one click.**

## What you get

- **+30 rich data fields** per Person and Company — seniority, skills, firmographics, funding, socials & more
- **Run it anywhere** — from the command menu, as a workflow step, or straight from AI chat
- **Identify website visitors** — turn an IP address into the company behind it
- **Smart matching** — finds the right profile from a LinkedIn, email, or domain, and only writes confident matches. Set the minimum likelihood in the app settings to adapt matching to your needs

## Billing

Pay only for matches, in Twenty credits — **not found and skipped records are free.**

- **Person match:** $0.15
- **Company match:** $0.075
- **IP match:** $0.075

## IP enrichment

**Enrich IP** identifies the company behind an IPv4 or IPv6 address, using PDL's [IP Enrichment API](https://docs.peopledatalabs.com/docs/ip-enrichment-api). It returns the company (name, website, industry, size, location, confidence) and writes nothing to your records. It identifies an organization, never a person.

- **Workflow step** — add **Enrich IP**, then use the returned company website to find or create the Company.
- **AI chat** — the **IP enrichment** skill and its `app_enrich_ip` tool.
- **API** — `POST /s/people-data-labs/enrich-ip` with a Twenty API key and a JSON body `{ "ip": "72.212.42.169" }`.

**Minimum confidence** (`very high` to `very low`) only returns, and bills, matches at least that confident. Residential, mobile, VPN and hosting addresses usually return no company.

## Match requirements

In the app settings, **Required fields for people matches** and **Required fields for company matches** select the output fields a match must contain, using PDL's [`required` parameter](https://docs.peopledatalabs.com/docs/input-parameters-person-enrichment-api#required). Both are empty by default.

All four enrichment workflow actions also have a **Required fields for a match** input. An empty selection uses the app setting, and any selection replaces it for that action. Refreshing a record that already has a PDL ID skips the requirements.

Company matches don't offer name and website: PDL ignores `required` when it names a field that is also sent as a matching input.
