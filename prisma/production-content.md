# Sourced production content

The content package lives in `prisma/production-content.mjs` and `prisma/production-questions.mjs`. It includes two recruitment notices, three original guides and a 25-question bilingual practice exam. The exam is original practice material and is not an official previous-year paper. Each question explanation links to its source.

## Running the seed

`npm run db:seed` validates the package without writing to a database.

`npm run db:seed:content` applies the package to the configured database in one transaction. It uses an existing platform question creator for the required creator reference. Set `CONTENT_CREATOR_ID` to select another existing creator. The seed does not create or delete users, attempts or results. Existing matching content is retained. A conflicting question stops the transaction for review.

Recruitment information comes from the issuing district pages. The notices link to the original advertisements. Check those pages for corrections, eligibility and deadlines before publishing further updates. The job API closes active notices with an ISO date after the end of that date in India.

## IDs and existing data

Prisma now generates UUIDv7 strings for new records that use schema defaults. Existing IDs and their references are unchanged. Converting existing CUIDs requires a separate, reviewed migration covering every reference and external integration. No such conversion was performed.

The older full seed remains in the repository and deletes existing data. Do not run it against production. Previously stored jobs, blogs and questions were not independently verified by this package. Review those records before a production launch.
