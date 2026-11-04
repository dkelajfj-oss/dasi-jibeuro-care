# 다시, 집으로

Cloudflare Pages static export + Cloudflare Email Service Worker.

Pages build command: `npm run build`
Pages output directory: `out`
Node.js: 20+

The contact form posts to `/api/contact` (Cloudflare Worker route). Configure `EMAIL` binding, sender domain, and admin recipient as Worker variables/secrets before enabling production email delivery.
