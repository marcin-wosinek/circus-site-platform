# Local Mollie checkout

Local wp-env sites can open Mollie's sandbox checkout through the
development-only must-use plugin
`wp-env/mu-plugins/fair-local-mollie-checkout.php`, from
[fair-event-plugins#2576](https://github.com/marcin-wosinek/fair-event-plugins/issues/2576).
It needs a Fair Payments Connector build that includes that change.

## Enable

The shared `wp-env/mu-plugins` directory is mounted into every managed site.
The helper does nothing unless the site's `.wp-env.json` sets both constants:

```json
"config": {
  "WP_ENVIRONMENT_TYPE": "local",
  "FAIR_LOCAL_MOLLIE_CHECKOUT": true
}
```

When the helper is active, `fair_payment_mode` reads as `test` at runtime and
payments are created without a `webhookUrl`. The value saved in the database
does not change. An admin notice says when the helper is active. Currently
enabled for: `lamutable.es`.

## After a production pull

`npm run pull -- <site-id> --apply` imports production's Mollie OAuth tokens.
They are encrypted with production's `SECURE_AUTH` salt, so they cannot be read
locally: the connector reports the credentials as unrecoverable, and checkout
fails with "Online payment is temporarily unavailable". After each pull,
reconnect Mollie in *Fair Payments Connector → Settings → Connection*, using a
development Mollie profile. Do not copy production salts into the local site.

## Status updates

Mollie cannot reach a local site, so there are no webhook callbacks. Payment
status updates through the buyer's return page or a manual sync in the admin.

## Disable

Remove `FAIR_LOCAL_MOLLIE_CHECKOUT` from the site's `.wp-env.json` and run
`npm run start -- <site-id>`.
