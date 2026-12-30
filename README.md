# Eji Eze Stenlund: coaching website

A static website on Cloudflare Workers, serving two domains (preliminary set-up, 26 October 2026;
the pages will be reworked once the premium offer is finished).

| Address | Shows | File |
| --- | --- | --- |
| ejiezestenlund.com | **Coming soon page for now** (`public/coming-soon.html`); the homepage stays in `public/home.html`. You can preview it at ejiezestenlund.com/?preview. To launch, set `COMING_SOON = false` in `worker.js`. | `public/coming-soon.html` / `public/home.html` |
| ejiezestenlund.com/party | Sign-up page for "Own Your Time: a virtual get-together" (Thu 17 Dec 2026). The form sends to MailerLite (group "Party - 17 Dec"), then goes to /party/thanks. Meta pixel: PageView, only after cookie consent (`public/consent.js`). | `public/party.html` |
| ejiezestenlund.com/party/thanks | Thank-you page ("You're in!") with calendar links. Meta pixel: PageView and **Lead** (Lead fires only here), only after cookie consent. | `public/party-thanks.html` (+ `public/own-your-time.ics`) |
| ejiezestenlund.com/survey | Survey page: "What's your single biggest challenge as a leader right now?" Film: `survey-film-16x9.mp4` on tablets and computers, `survey-film.mp4` (4:5) on phones, each with its cover (`survey-film-16x9-poster.jpg`, `survey-film-poster.jpg`); the 16:9 cover is also the share picture. The form sends to MailerLite (group "Survey - biggest challenge"), then goes to /survey/thanks. A long answer (up to 4,000 characters) is split over the fields `survey_challenge`, `_2`, `_3` and `_4`, because MailerLite holds 1,024 characters per field; read them one after the other. noindex. Meta pixel: PageView, only after cookie consent. | `public/survey.html` |
| ejiezestenlund.com/survey/thanks | Survey thank-you page, with the invitation to /masterclass. noindex. Meta pixel: PageView and **Lead** (only after a sent form, once per visit), only after cookie consent. | `public/survey-thanks.html` |
| ejiezestenlund.com/own-your-2027 | Paid workshop page "Own Your 2027" (Mon 21 Dec 2026, $47). Every "Save my seat" scrolls to the ticket box; the button in the ticket box goes to the Stripe payment link. Meta pixel: PageView, only after cookie consent. Video `own-your-2027-video.mp4`, cover `own-your-2027-poster.jpg`, portrait `eji-portrait-2027.jpg`. | `public/own-your-2027.html` |
| ejiezestenlund.com/own-your-2027/thanks | Thank-you page after payment (Stripe redirects here). Meta pixel: PageView and **Purchase** ($47 USD, once per visit), only after cookie consent. | `public/own-your-2027-thanks.html` (+ `public/own-your-2027.ics`) |
| ejiezestenlund.com/api/stripe-webhook | Stripe webhook (`checkout.session.completed`): adds each Own Your 2027 buyer to the MailerLite group "Own Your 2027 - buyers" with the fields `oy27_replay` and `oy27_updates` (yes/no). See "Stripe → MailerLite" below. | `worker.js` |
| ejiezestenlund.com/privacy | Privacy policy (linked from the cookie banner, the party form and the party footers). No pixel. | `public/privacy.html` |
| theownershipreset.com and theownershipreset.com/leaders | Leaders page (The Ownership Reset sales page) | `public/leaders.html` |
| theownershipreset.com/owners | Owners page: **paused**, kept and reachable by direct link only, not linked from any other page | `public/owners.html` |

- `worker.js` does the routing: www addresses redirect to the address without www; other pages on
  ejiezestenlund.com redirect to theownershipreset.com; theownershipreset.com/home redirects to ejiezestenlund.com.
- `public/index.html` is the earlier main page ("The Ownership Reset Method"). It is no longer shown; kept for reference.
- Photos: `eji-hero-bg.jpg` (stage photo: homepage and leaders hero), `eji-hero-sunrise.jpg` (not in use), `eji-about.jpg` (portraits),
  `eji-hero-portrait.jpg` (social media preview).

Every new page follows `PAGE-FORMAT.md` (see also `CLAUDE.md`). The shared design is in `public/page-frame.css`, with
`public/page-frame.js` for the sticky bar and the films; /survey and /survey/thanks use them.

## Still to add
Testimonials, prices and dates: add only real ones, once the offer is finished.

### Later improvement: Purchase pixel on paid pages (sales page template)
Noted 11 Dec 2026, not done yet. Today the Own Your 2027 thank-you page sends Purchase with a fixed $47, once per
browser tab, to anyone who opens the page. So it misses add-ons (the $17 replay makes $64) and counts visits without
an order (new tab, bookmark, shared link). For this and future paid pages:
1. In Stripe, set the payment link's after-payment address to `.../thanks?session_id={CHECKOUT_SESSION_ID}`.
2. The worker looks up that session with the existing restricted key and only reports a paid order.
3. The thank-you page fires Purchase once per order (remembered per session id), with the real amount and currency,
   and the session id as Meta's eventID so a later server-side event can't count it twice.
4. Without a valid session id the page still shows, but sends no Purchase.

## Booking and sign-ups
- Bookings: the "Book your Discovery Conversation" section embeds Calendly
  (`calendly.com/eji-ezestenlund/30min`). Change the `data-url` in `home.html`, and the Calendly links in `leaders.html`, to use another event.
- Register interest (programme and/or masterclass): the form sends to Formspree, which emails you each sign-up and keeps a list
  (form `xoejpvjz`, set in the form's `action` in `leaders.html`).

## Deploying on Cloudflare
In the Cloudflare dashboard: **Workers & Pages → Create → Import a repository**, choose this repo,
leave the build command empty, and use `npx wrangler deploy` as the deploy command.
Each change pushed to the main branch then goes live on its own.


## Stripe → MailerLite (Own Your 2027, 10 Dec 2026)
After a paid checkout on the Own Your 2027 payment link (`plink_1UlBS7DXVqmk2QgC7GuZk0SX`), Stripe calls
`/api/stripe-webhook`. The worker checks Stripe's signature, reads the line items from Stripe and adds the buyer to the
MailerLite group "Own Your 2027 - buyers" (created if missing): `oy27_replay` = yes if they bought the replay and workbook
(`price_1UlBJ1DXVqmk2QgCfZuPJ98n`), `oy27_updates` = yes only if they chose "Yes, please email me" at checkout.
Send marketing emails only to buyers with `oy27_updates` = yes.
- Secrets (Cloudflare → Workers & Pages → walkwitheji → Settings → Variables and secrets, type "Secret"):
  `STRIPE_WEBHOOK_SECRET` (whsec_…), `STRIPE_RESTRICTED_KEY` (restricted key, Checkout Sessions: Read), `MAILERLITE_API_KEY`.
- To test with Stripe's test mode: add a plain variable `OY27_PAYMENT_LINK` with the test payment link's id (plink_…),
  and use the test-mode signing secret and key; remove it and switch back to the live ones afterwards.
- MailerLite automation (welcome email with the Zoom link on joining the group, reminders the day before and one hour before) is set up in MailerLite.

## Masterclass VIP ($47, 29 Dec 2026)
After sign-up on /masterclass, people go to the VIP offer (`/masterclass/vip`) and then to their confirmation. Share picture: `masterclass-share-image.jpg`.
- Webhook: a paid checkout on `plink_1UndrYDXVqmk2QgCT7sv9YmK` adds the buyer to the MailerLite groups "Masterclass - 27 Jan - VIP"
  and "Masterclass - 27 Jan", with `mc_vip_updates` = yes only if they chose "Yes, please email me" (else no). Same endpoint and
  secrets as Own Your 2027. Test mode: plain variable `MC_VIP_PAYMENT_LINK`.
- `/masterclass/vip-thanks`: the questions save to `mc_role`, `mc_excited`, `mc_challenge` and `mc_vip_question`.
- The payment link's after-payment address must be `https://ejiezestenlund.com/masterclass/vip-thanks?session_id={CHECKOUT_SESSION_ID}`:
  the page asks `/api/masterclass-vip-paid` whether that order is paid, and only then sends Purchase (47 USD) to Meta.
- Meta, only after cookie consent and once per person: Lead after a sent sign-up form, on whichever page comes first
  (`/masterclass/thanks`, `/masterclass/vip`, `/masterclass/vip-thanks`); Purchase on `/masterclass/vip-thanks`.
