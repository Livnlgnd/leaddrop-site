# LeadDrop — static storefront

Live site: **https://livnlgnd.github.io/leaddrop-site/**

This repository contains the GitHub Pages build of the LeadDrop storefront: landing
page, pack catalog, pack detail pages, redacted samples, pricing, FAQ, and legal pages.

## What is here

```
docs/                     generated static site (deployed by Actions)
  index.html              landing page
  catalog/                45 industry/state packs
  pack/<key>/             13 pack detail pages with samples
  sample/<key>/           per-niche redacted sample pages
  pricing/ faq/ how-it-works/ legal/ thanks/
  static/                 styles.css, site.js, favicon.svg
  robots.txt sitemap.xml 404.html .nojekyll
.github/workflows/pages.yml
```

Everything is server-rendered at build time, so pages work without JavaScript.
JavaScript only adds catalog filters, mobile navigation, and sample dropdowns.

## How it is generated

From the LeadDrop engine (`leadengine` package), against the local SQLite inventory:

```powershell
python -m leadengine.static_build `
  --out C:\Users\belld\leaddrop-site\docs `
  --base /leaddrop-site `
  --public-url https://livnlgnd.github.io/leaddrop-site `
  --payment-one-time    "https://buy.stripe.com/..." `
  --payment-subscription "https://buy.stripe.com/..."
```

Rebuild and commit `docs/` whenever inventory changes.

## Support page

`/support` has a contact form and direct email. On Pages the form falls back to
`mailto:` because static hosting cannot accept POSTs. To make it submit directly, deploy
the Python app and rebuild with:

```powershell
$env:SUPPORT_FORM_ENDPOINT="https://app.yourdomain.com"
$env:SUPPORT_EMAIL="support@yourdomain.com"
.\publish.ps1
```

The Python app stores tickets, sends an automatic acknowledgement with a ticket ID, and
exposes an admin inbox with reply/close/reopen and IMAP sync.

## GitHub Pages limitations (important)

Pages is static hosting. It cannot run:

- the Python API (`/api/*`)
- Stripe/Lemon Squeezy webhooks
- SQLite inventory
- signed download tokens or ZIP delivery

So this deployment is the **storefront and catalog**. Buy buttons point to hosted
payment links (or a prefilled order email if no link is configured). Fulfillment —
webhook → token → emailed ZIP — must run on the Python app or a serverless
equivalent (Render, Fly.io, Cloudflare Workers + R2, etc.).

If you want the full zero-touch flow on one host, deploy the Python app instead and
point the domain there. Pages is best used as a fast marketing layer in front of it.

## Enabling Pages

The workflow `.github/workflows/pages.yml` deploys `docs/` using GitHub's official
Pages actions. Repository settings → Pages → Source: **GitHub Actions**.

## Publishing with payment links or a custom domain

Use `publish.ps1` from the repo root (it rebuilds `docs/`, commits, and pushes):

```powershell
# Keep the GitHub Pages URL
.\publish.ps1 -OneTime "https://buy.stripe.com/..." `
              -Subscription "https://buy.stripe.com/..."

# Custom domain (serves at the root, writes docs/CNAME)
.\publish.ps1 -Domain "leads.example.com" `
              -OneTime "https://buy.stripe.com/..." `
              -Subscription "https://buy.stripe.com/..."

# Lemon Squeezy instead of Stripe
.\publish.ps1 -Provider lemonsqueezy -OneTime "..." -Subscription "..."
```

For a custom domain, add a DNS `CNAME` record for the subdomain pointing to
`livnlgnd.github.io`, then enable **Enforce HTTPS** in the repository's Pages settings.

## Local preview

```powershell
python -m http.server 8899 --directory C:\Users\belld\_pages
# open http://127.0.0.1:8899/leaddrop-site/
```
