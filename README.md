# Better HN

An alternative frontend for Hacker News available at [bhn.pajecawav.dev](https://bhn.pajecawav.dev).

[![Screenshot](https://github.com/user-attachments/assets/17fb41fa-04ac-4b9e-840b-f37ffc17e260)](https://bhn.pajecawav.dev)

[![Screenshot](https://github.com/user-attachments/assets/5504a3ae-8bbc-4db6-a413-82e25dc546d9)](https://bhn.pajecawav.dev)

## Tests

```sh
pnpm exec playwright install chromium
pnpm build
pnpm test
```

E2E tests run the built app on port 3100 and a local API fixture server on 3101. Playwright starts and stops both; these ports must be free. The app uses
`BHN_API_URL` to read fixtures instead of the production API. Browser requests
to Algolia are fulfilled locally, and browser time is fixed for date filters.
Unexpected external browser requests or unknown fixture API endpoints fail tests.
No new dependencies or production code changes are needed.

Test data lives in `e2e/support/data.ts`; shared routing and network guards live
in `e2e/fixtures.ts`. Import `test` and `expect` from `./fixtures` in new specs.
These tests verify the frontend against a fixed API contract, not the availability
or correctness of the live API.
