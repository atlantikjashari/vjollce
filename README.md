# Vjollce

Storefront for Vjollce chunky knit blankets. Static Astro site, one small Cloudflare Worker for orders. No online payment.

```
customer ── /porosia form ──▶ Worker /api/order ──▶ D1 (safety copy)
                                       └──▶ Google Apps Script ──▶ Google Sheet row + email to the shop
```

An order is saved in D1 before anything else. If Google is unreachable, a cron job retries every 5 minutes, so no order is lost and none is added twice.

## Change prices, sizes, colours, contact

Everything is in [`src/config/shop.ts`](src/config/shop.ts).

- **Prices:** set `price` on each size. While any price is `null`, the site says "Çmimi me marrëveshje" and hides totals.
- **Sizes:** set `dimensions`, for example `'130 × 170 cm'`.
- **Material, weight, care, delivery time:** fill `details`. Rows left `null` are not shown.
- **Public email:** set `shop.email` once the mailbox on the domain works.
- **Real photos:** replace the files in `src/assets` with the same names, then set `imagesAre3D: false`.

Push to `main` and Cloudflare builds and deploys the site.

## Run it locally

```bash
npm install
npm run db:local     # once
npm run dev          # pages only, live reload
npm run preview      # pages + order API, on http://localhost:8787
npm test
```

## Google Sheet

1. Create a Google Sheet, open **Extensions → Apps Script**, paste [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
2. Generate a long random secret. Put only its SHA-256 hash in `SECRET_SHA256`; the secret itself never goes into the sheet or the repo.
3. Run `setup` once and allow access.
4. **Deploy → New deployment → Web app**, execute as *Me*, access *Anyone*. Copy the `/exec` URL.
5. Store the URL and the secret on the Worker: `npx wrangler secret put SHEETS_URL` and `npx wrangler secret put SHEETS_SECRET`.

After editing the script, use **Deploy → Manage deployments → Edit → New version**, so the URL stays the same.

Never commit the secret or the `/exec` URL. The hash is safe to commit.
