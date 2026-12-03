# sein-basel.ch

- Production URL is https://sein-basel.ch.
- Local WordPress runs at http://localhost:9798.
- Production runs the stock Twenty Twenty-Five theme, so the local
  environment installs it from WordPress.org. There is no tracked theme yet.
- SSH settings belong in the ignored root file `.env.import-local/sein-basel.ch`.
  See [the credential example](.env.import-local.example).

Run these commands from the repository root:

```sh
npm run bootstrap -- sein-basel.ch --apply
npm run start -- sein-basel.ch
npm run stop -- sein-basel.ch
npm run update -- sein-basel.ch
```

Bootstrap reads production and replaces the local database and uploads.
Production also has the `hostinger-ai-assistant`, `hostinger-easy-onboarding`,
and `hostinger-reach` plugins active; las-musas.es found that the generated
WordPress.org URLs for the first two return HTTP 404, so plugin mounting may
need the same site-specific decision here.
