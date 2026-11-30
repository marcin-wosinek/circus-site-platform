# Local HTTPS

Local wp-env sites serve plain HTTP on their registered port. HTTPS is an
opt-in layer: a [Caddy](https://caddyserver.com) reverse proxy terminates TLS
with a locally trusted certificate and forwards to each site's port.

## One-time setup

```sh
brew install caddy
caddy trust          # installs Caddy's local CA into the system keychain (asks for your password)
```

Then enable HTTPS for every platform command, for example in `~/.zshrc`:

```sh
export LOCAL_HTTPS=1
```

## Daily use

```sh
npm run start -- acro-agenda.es     # with LOCAL_HTTPS=1 in the environment
```

Each registered site is available at `https://<site-id>.localhost`, for example
`https://acro-agenda.es.localhost`.

With `LOCAL_HTTPS=1`, `start`, `update`, and `pull` manage the proxy: they
regenerate the ignored `.caddy/Caddyfile` from `sites.json`, then reload the
running Caddy or start it in the background (`caddy start`). One Caddy serves
every site and keeps running after `stop`; a stopped site answers with a 502
until it starts again. After a reboot, the first site start brings it back.
The background Caddy logs to the ignored `.caddy/caddy.log`.

Manual control, rarely needed:

```sh
npm run https:proxy    # foreground Caddy with logs, for debugging (stop the background one first)
npm run https:stop     # stop the background Caddy
```

## What `LOCAL_HTTPS=1` changes

- `start` and `update` write the HTTPS URL to `.wp-env.override.json` as
  `CIRCUS_SITE_PLATFORM_LOCAL_URL` and `WP_CONTENT_URL`. wp-env always appends
  its port to `WP_HOME` and `WP_SITEURL`, so the `local-https.php` must-use
  plugin applies the URL to the `home` and `siteurl` options instead.
- `import`, `pull`, and `content:*` use the HTTPS URL as the local URL, so
  the import search-replace writes HTTPS URLs into the local database.
- `LOCAL_URL` still overrides the derived URL in every command.

The same must-use plugin marks requests that arrive with
`X-Forwarded-Proto: https` as HTTPS, so `is_ssl()`, admin redirects, and
secure cookies work behind the proxy.

## Switching an existing site

Restart the site with `LOCAL_HTTPS=1` so the constants change. Content in the
database still contains `http://localhost:<port>` links until the site is
pulled again, or until they are rewritten locally:

```sh
cd sites/<site-id>
npx @wordpress/env run cli wp search-replace http://localhost:<port> https://<site-id>.localhost --all-tables-with-prefix --precise
```

Switching back requires the reverse replacement.

## Limitations

- WordPress cannot reach its own HTTPS URL from inside the container, so
  loopback requests (WP-Cron spawning, Site Health checks) may report errors.
- `http://localhost:<port>` still answers, but WordPress redirects it to the
  HTTPS URL while `LOCAL_HTTPS=1` is in effect.
