// Two domains, one site (preliminary set-up, 26 Oct 2026):
// - ejiezestenlund.com/                -> personal coaching homepage (public/home.html)
// - ejiezestenlund.com/party           -> party sign-up page, "Own Your Time" 17 Dec (public/party.html)
// - ejiezestenlund.com/party/thanks    -> party thank-you page, fires the Meta Lead (public/party-thanks.html)
// - ejiezestenlund.com/survey          -> survey page, the "biggest challenge" question (public/survey.html) noindex
// - ejiezestenlund.com/survey/thanks   -> survey thank-you page, fires the Meta Lead after a sent form (public/survey-thanks.html)
// - ejiezestenlund.com/own-your-time.ics -> calendar file for the party (public/own-your-time.ics)
// - ejiezestenlund.com/privacy         -> privacy policy (public/privacy.html)
// - ejiezestenlund.com/own-your-2027   -> paid workshop page, Mon 21 Dec, Stripe payment link (public/own-your-2027.html)
// - ejiezestenlund.com/own-your-2027/thanks -> thank-you page after payment, fires the Meta Purchase (public/own-your-2027-thanks.html)
// - ejiezestenlund.com/own-your-2027.ics -> calendar file for the workshop (public/own-your-2027.ics)
// - ejiezestenlund.com/masterclass     -> masterclass ticket page, Wed 27 Jan 2027 (public/masterclass.html) DRAFT, noindex
// - ejiezestenlund.com/masterclass/vip -> VIP upgrade page, shown straight after sign-up (public/masterclass-vip.html)
// - ejiezestenlund.com/masterclass/thanks -> thank-you, free seat (public/masterclass-thanks.html)
// - ejiezestenlund.com/masterclass/vip-thanks -> thank-you, VIP seat (public/masterclass-vip-thanks.html)
// - ejiezestenlund.com/masterclass.ics, /masterclass-vip.ics -> calendar files for the two thank-you pages
// - POST /api/masterclass-answers  -> saves the /masterclass/thanks questions on the person's MailerLite contact (see below)
// - POST /api/stripe-webhook           -> Stripe "checkout.session.completed": adds Own Your 2027 and masterclass VIP buyers to MailerLite (see below)
// - POST /api/masterclass-vip-paid    -> tells /masterclass/vip-thanks whether its Stripe payment is real and paid (yes/no, nothing else)
//   any other page on ejiezestenlund.com -> redirect (301) to the same path on theownershipreset.com
//   (images and other files are served directly so the homepage can use them)
// - theownershipreset.com/             -> leaders page (public/leaders.html)
// - theownershipreset.com/leaders      -> leaders page (same page)
// - theownershipreset.com/owners       -> owners page (paused: kept, reachable by direct link only)
// - theownershipreset.com/home         -> redirect to ejiezestenlund.com
// - www. addresses                     -> redirect to the same address without www.
// The old main page (public/index.html, "The Ownership Reset Method") is no longer shown.
// COMING SOON (10 Nov 2026): while true, ejiezestenlund.com/ shows public/coming-soon.html instead of the
// homepage. The homepage (public/home.html) is kept unchanged; preview it at ejiezestenlund.com/?preview
// To launch: set COMING_SOON to false and push.
const COMING_SOON = true;
const MAIN_HOST = "theownershipreset.com";
const HOME_HOST = "ejiezestenlund.com";
const FILE = /\.(jpe?g|png|webp|gif|svg|ico|css|js|txt|xml|woff2?|mp4)$/i;

function redirect(url, host, path) {
  const to = new URL(url.toString());
  to.protocol = "https:";
  to.hostname = host;
  if (path !== undefined) to.pathname = path;
  return Response.redirect(to.toString(), 301);
}

// Videos: iPhones and iPads ask for a video in pieces ("Range" requests) and may refuse to play it if the
// server sends the whole file instead. The static file server doesn't answer Range, so we cut the piece here.
// The piece is passed on while the file is being read, never after reading all of it, so a film starts quickly.
// Cloudflare keeps a copy of each film (serving pieces straight from it), and browsers keep it for a day.
const VIDEO_BROWSER_CACHE = "public, max-age=86400";
// How long each film is, in bytes, under its fingerprint (ETag). Cloudflare doesn't tell the worker the length, and a
// piece can't be sent without it. New or replaced film: add a line here. "curl -I" on the live film shows its ETag (a
// local test server shows another one). A film that is missing here still plays, but starts slower on the first visits:
// the worker then has to read all of it to learn its length.
const VIDEO_SIZE = {
  '"e8b1bc8b44f5bf4a023d635e84febb14"': 10151683, // survey-film.mp4
  '"b958863b8b96adcdb8f256bc7757052d"': 22530160, // survey-film-16x9.mp4
  '"82410b4c1f0904ed1188168187f5d2dc"': 23227897, // own-your-2027-video.mp4
};
async function serveVideo(request, env, ctx) {
  const res = await env.ASSETS.fetch(request);
  const etag = res.headers.get("ETag");
  const h = new Headers(res.headers);
  h.set("Accept-Ranges", "bytes");
  if (res.ok || res.status === 304) h.set("Cache-Control", VIDEO_BROWSER_CACHE);

  const range = (request.headers.get("Range") || "").trim();
  const m = /^bytes=(\d*)-(\d*)$/.exec(range);
  const ifRange = request.headers.get("If-Range"); // the browser has pieces of an older film: send the whole new one
  if (res.status !== 200 || request.method !== "GET" || !m || (m[1] === "" && m[2] === "") || (ifRange && ifRange !== etag)) {
    return new Response(res.body, { status: res.status, headers: h });
  }

  // Cloudflare's copy. The film's ETag is part of its name, so a replaced film is never served from an old copy.
  if (etag) {
    const name = new URL(request.url);
    name.search = "?film=" + encodeURIComponent(etag);
    try {
      const hit = await caches.default.match(new Request(name, { headers: { Range: range } }));
      if (hit && hit.status === 206 && hit.headers.get("Content-Range") && hit.headers.get("Content-Length")) {
        drop(res.body);
        h.set("Content-Range", hit.headers.get("Content-Range"));
        h.set("Content-Length", hit.headers.get("Content-Length"));
        return new Response(hit.body, { status: 206, headers: h });
      }
      if (hit) drop(hit.body);
      else ctx.waitUntil(keepVideo(name, request.url, env).catch(() => {}));
    } catch (e) { /* no copy to be had: cut the piece from the file */ }
  }

  let size = VIDEO_SIZE[etag], whole = null;
  if (!size) { whole = await res.arrayBuffer(); size = whole.byteLength; }
  let start, end;
  if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }     // bytes=-500 (the last 500)
  else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    if (!whole) drop(res.body);
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size, "Accept-Ranges": "bytes" } });
  }
  h.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  h.set("Content-Length", String(end - start + 1));
  if (whole) return new Response(whole.slice(start, end + 1), { status: 206, headers: h });
  const { readable, writable } = new FixedLengthStream(end - start + 1);
  ctx.waitUntil(copyPiece(res.body, writable, start, end, size).catch(() => {})); // fails when the visitor leaves: fine
  return new Response(readable, { status: 206, headers: h });
}
function drop(body) { if (body) body.cancel().catch(() => {}); }
async function keepVideo(name, address, env) {
  const film = await env.ASSETS.fetch(new Request(address));
  if (film.status !== 200) return drop(film.body);
  const h = new Headers(film.headers);
  h.set("Cache-Control", "public, max-age=2592000");
  await caches.default.put(new Request(name), new Response(film.body, { headers: h }));
}
// Passes on bytes start..end of the file, piece by piece, and stops reading after the last one
async function copyPiece(body, writable, start, end, size) {
  const reader = body.getReader(), writer = writable.getWriter();
  try {
    let at = 0;
    if (start === 0 && end === size - 1) {
      reader.releaseLock(); writer.releaseLock();
      return await body.pipeTo(writable);
    }
    while (at <= end) {
      const { done, value } = await reader.read();
      if (done) break;
      const next = at + value.byteLength;
      if (next > start) await writer.write(value.subarray(Math.max(0, start - at), Math.min(value.byteLength, end + 1 - at)));
      at = next;
      if (at > start && end === size - 1 && at < size) { // the rest of the file is wanted: pass it straight through
        reader.releaseLock(); writer.releaseLock();
        return await body.pipeTo(writable);
      }
    }
    await writer.close();
    reader.cancel().catch(() => {});
  } catch (e) {
    reader.cancel(e).catch(() => {});
    writer.abort(e).catch(() => {});
    throw e;
  }
}

function serve(request, env, path) {
  const url = new URL(request.url);
  url.pathname = path;
  return env.ASSETS.fetch(new Request(url.toString(), request));
}

// ---------------------------------------------------------------------------------------------
// SOCIAL LINKS: one shared footer for every page on ejiezestenlund.com (added 12 Dec 2026)
// Every page served below gets the same small row of icons, so new pages get it automatically.
// Where the row goes:
//   - right after the page's email line, if the page has one marked class="contact" or data-social-footer
//   - otherwise at the very bottom of the page, as a quiet navy strip with the email line and the icons
// To add or change a link: fill in its url below and push. An empty url is simply not shown.
// Business accounts only: never Eji's private Instagram (ejieze) or anything Osisi. No phone, no address.
const SOCIAL = [
  { name: "LinkedIn", url: "https://www.linkedin.com/in/eji-eze-stenlund-672721aa/" },
  { name: "Instagram", url: "https://www.instagram.com/ejiezestenlund" },
  { name: "Facebook", url: "https://www.facebook.com/ejiezestenlund" },
  { name: "YouTube", url: "" },    // comes later
];
const SOCIAL_EMAIL = "eji@ejiezestenlund.com";
const SOCIAL_ICONS = { // simple line icons (Feather, MIT licence), 24x24
  LinkedIn: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
  Instagram: '<rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
  Facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  YouTube: '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/>',
};
const SOCIAL_CSS = '<style>' +
  '.ees-social{display:flex;justify-content:center;align-items:center;gap:18px;margin:14px 0 0}' +
  '.ees-social a{display:inline-flex;color:inherit;opacity:.85;transition:opacity .2s}' +
  '.ees-social a:hover,.ees-social a:focus-visible{opacity:1}' +
  '.ees-social svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
  '.contact .ees-social a{color:#f3c9a8}' +
  '.ees-foot{background:#0e1940;color:#b8bfd8;text-align:center;font:15px/1.7 Inter,system-ui,sans-serif;padding:28px 20px 32px}' +
  '.ees-foot p{margin:0}.ees-foot p a{color:#f3c9a8}.ees-foot .ees-social a{color:#f3c9a8}' +
  '</style>';

function socialRow() {
  const links = SOCIAL.filter((s) => s.url).map((s) =>
    '<a href="' + s.url + '" target="_blank" rel="noopener" aria-label="Eji Eze Stenlund on ' + s.name + '" title="' + s.name + '">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true">' + SOCIAL_ICONS[s.name] + '</svg></a>').join("");
  return links ? '<span class="ees-social">' + links + '</span>' : "";
}

function withSocial(response) {
  const type = response.headers.get("Content-Type") || "";
  if (!type.includes("text/html")) return response;
  const row = socialRow();
  if (!row) return response;
  let placed = false;
  const nextToEmail = { element(el) { if (placed) return; placed = true; el.append(row, { html: true }); } };
  return new HTMLRewriter()
    .on("head", { element(el) { el.append(SOCIAL_CSS, { html: true }); } })
    .on("p.contact", nextToEmail)
    .on("[data-social-footer]", nextToEmail)
    .on("body", { element(el) { el.onEndTag((end) => { if (!placed) end.before(
      '<footer class="ees-foot"><p>Questions? Write to me at <a href="mailto:' + SOCIAL_EMAIL + '">' + SOCIAL_EMAIL + '</a></p>' + row + '</footer>',
      { html: true }); }); } })
    .transform(response);
}

async function page(request, env, path) {
  return withSocial(await serve(request, env, path));
}

// ---------------------------------------------------------------------------------------------
// STRIPE -> MAILERLITE (Own Your 2027 buyers), added 10 Dec 2026
// Stripe sends "checkout.session.completed" to /api/stripe-webhook. We check Stripe's signature, keep only
// paid sessions from the Own Your 2027 payment link, read the line items from Stripe (to see whether the
// replay + workbook add-on was bought), then add the buyer to the MailerLite group "Own Your 2027 - buyers"
// with the fields oy27_replay (yes/no) and oy27_updates (yes/no, from the checkout dropdown
// "Email me about future events and offers?"). The group and fields are created if they don't exist.
// Secrets (Cloudflare -> Worker -> Settings -> Variables and secrets), never in this file:
//   STRIPE_WEBHOOK_SECRET  the endpoint's signing secret (whsec_...)
//   STRIPE_RESTRICTED_KEY  a Stripe restricted key with Read access to Checkout Sessions (rk_live_...)
//   MAILERLITE_API_KEY     a MailerLite API token
// Optional plain variable OY27_PAYMENT_LINK: another payment link id to accept (e.g. the test-mode one).
const OY27 = {
  paymentLink: "plink_1UlBS7DXVqmk2QgC7GuZk0SX",
  replayPrice: "price_1UlBJ1DXVqmk2QgCfZuPJ98n",
  group: "Own Your 2027 - buyers",
};
const ML_API = "https://connect.mailerlite.com/api";

async function stripeWebhook(request, env) {
  const body = await request.text();
  if (!env.STRIPE_WEBHOOK_SECRET) return new Response("Webhook secret missing", { status: 500 });
  const ok = await verifyStripe(body, request.headers.get("Stripe-Signature") || "", env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return new Response("Bad signature", { status: 400 });

  let event;
  try { event = JSON.parse(body); } catch (e) { return new Response("Bad JSON", { status: 400 }); }
  if (event.type !== "checkout.session.completed") return json({ ignored: "event type" });
  const session = event.data && event.data.object;
  if (isVipSession(session, env)) return vipWebhook(session, env);
  const links = [OY27.paymentLink, env.OY27_PAYMENT_LINK].filter(Boolean);
  if (!session || !links.includes(session.payment_link)) return json({ ignored: "other payment link" });
  if (session.payment_status !== "paid") return json({ ignored: "not paid" });

  try {
    const buyer = await oy27Buyer(session, env);
    await mailerliteAdd(buyer, env);
    return json({ ok: true, replay: buyer.replay, updates: buyer.updates });
  } catch (err) {
    // A 500 makes Stripe retry later (for up to three days).
    console.log("stripe-webhook error", session.id, String(err));
    return new Response("Error: " + String(err), { status: 500 });
  }
}

async function oy27Buyer(session, env) {
  const d = session.customer_details || {};
  const email = d.email || session.customer_email;
  if (!email) throw new Error("no email on session");
  const ci = session.collected_information || {};
  const fullName = d.name || ci.individual_name || d.individual_name || "";
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  // Line items are not in the webhook: ask Stripe for them.
  if (!env.STRIPE_RESTRICTED_KEY) throw new Error("STRIPE_RESTRICTED_KEY missing");
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(session.id) + "?expand[]=line_items", {
    headers: { Authorization: "Bearer " + env.STRIPE_RESTRICTED_KEY },
  });
  if (!r.ok) throw new Error("Stripe API " + r.status + " " + (await r.text()).slice(0, 200));
  const full = await r.json();
  const items = (full.line_items && full.line_items.data) || [];
  const replay = items.some((li) => li.price && li.price.id === OY27.replayPrice);

  // Optional dropdown: "Yes, please email me" = yes; "No, thanks" or empty = no.
  let updates = false;
  for (const f of full.custom_fields || session.custom_fields || []) {
    if (f.type !== "dropdown" || !f.dropdown || !f.dropdown.value) continue;
    const label = ((f.label && f.label.custom) || "").toLowerCase();
    const opt = (f.dropdown.options || []).find((o) => o.value === f.dropdown.value);
    const chosen = ((opt && opt.label) || f.dropdown.value).toLowerCase();
    if (label.includes("email me") || label.includes("future events")) updates = chosen.startsWith("yes");
  }
  return { email, first: parts[0] || "", last: parts.slice(1).join(" "), replay, updates };
}

async function ml(env, method, path, data) {
  const r = await fetch(ML_API + path, {
    method,
    headers: { Authorization: "Bearer " + env.MAILERLITE_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
  const text = await r.text();
  if (!r.ok) throw new Error("MailerLite " + method + " " + path + " " + r.status + " " + text.slice(0, 200));
  return text ? JSON.parse(text) : {};
}

async function mailerliteAdd(b, env) {
  if (!env.MAILERLITE_API_KEY) throw new Error("MAILERLITE_API_KEY missing");
  // The group: find it by name, or create it.
  const found = await ml(env, "GET", "/groups?limit=100&filter[name]=" + encodeURIComponent(OY27.group));
  let group = (found.data || []).find((g) => g.name === OY27.group);
  if (!group) group = (await ml(env, "POST", "/groups", { name: OY27.group })).data;
  // The two fields: create them if they don't exist.
  const fields = (await ml(env, "GET", "/fields?limit=100")).data || [];
  for (const key of ["oy27_replay", "oy27_updates"]) {
    if (!fields.some((f) => f.key === key)) await ml(env, "POST", "/fields", { name: key, type: "text" });
  }
  // Add or update the subscriber, in the group. (Adding is safe to repeat if Stripe sends the event twice.)
  const f = { oy27_replay: b.replay ? "yes" : "no", oy27_updates: b.updates ? "yes" : "no" };
  if (b.first) f.name = b.first;
  if (b.last) f.last_name = b.last;
  await ml(env, "POST", "/subscribers", { email: b.email, fields: f, groups: [String(group.id)] });
}

// ---------------------------------------------------------------------------------------------
// MASTERCLASS VIP ($47), added 29 Dec 2026. Same Stripe webhook and secrets as Own Your 2027, its own payment link.
// A paid buyer is added to the MailerLite groups "Masterclass - 27 Jan - VIP" and "Masterclass - 27 Jan" (nothing
// happens in a group they are already in), with mc_vip_updates = yes only if they chose "Yes, please email me" at
// checkout, otherwise no. The group and fields are created if they don't exist.
// Optional plain variable MC_VIP_PAYMENT_LINK: another payment link id to accept (e.g. the test-mode one).
const MC_VIP = { paymentLink: "plink_1UndrYDXVqmk2QgCT7sv9YmK", group: "Masterclass - 27 Jan - VIP" };

function isVipSession(session, env) {
  return !!(session && session.payment_link && [MC_VIP.paymentLink, env.MC_VIP_PAYMENT_LINK].includes(session.payment_link));
}

async function vipWebhook(session, env) {
  if (session.payment_status !== "paid") return json({ ignored: "not paid" });
  try {
    return json({ ok: true, vip: true, updates: await vipAdd(session, env) });
  } catch (err) {
    console.log("stripe-webhook VIP error", session.id, String(err));
    return new Response("Error: " + String(err), { status: 500 }); // Stripe tries again later
  }
}

function vipEmail(session) {
  return String((session.customer_details && session.customer_details.email) || session.customer_email || "").trim().toLowerCase();
}

async function vipAdd(session, env) {
  if (!env.MAILERLITE_API_KEY) throw new Error("MAILERLITE_API_KEY missing");
  const email = vipEmail(session);
  if (!email) throw new Error("no email on session");
  const d = session.customer_details || {}, ci = session.collected_information || {};
  const parts = (d.name || d.individual_name || ci.individual_name || "").trim().split(/\s+/).filter(Boolean);
  const answer = (session.custom_fields || []).find((f) => f.type === "dropdown" && /email me|future events/i.test((f.label && f.label.custom) || ""));
  const updates = /^yes/i.test((answer && answer.dropdown && answer.dropdown.value) || "");

  const found = await ml(env, "GET", "/groups?limit=100&filter[name]=" + encodeURIComponent(MC_VIP.group));
  let group = (found.data || []).find((g) => g.name === MC_VIP.group);
  if (!group) group = (await ml(env, "POST", "/groups", { name: MC_VIP.group })).data;
  const have = (await ml(env, "GET", "/fields?limit=100")).data || [];
  for (const key of ["mc_vip_updates", MC.vipFields.vipq]) {
    if (!have.some((f) => f.key === key)) await ml(env, "POST", "/fields", { name: key, type: "text" });
  }
  // Add or update (safe to repeat if Stripe sends the event twice). Other groups and answers stay as they are.
  const fields = { mc_vip_updates: updates ? "yes" : "no" };
  if (parts[0]) fields.name = parts[0];
  if (parts.length > 1) fields.last_name = parts.slice(1).join(" ");
  await ml(env, "POST", "/subscribers", { email, fields, groups: [String(group.id), MC.group] });
  return updates;
}

// The paid VIP checkout behind a session id from Stripe's return address, or null if it isn't one
async function vipSession(id, env) {
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(String(id || ""))) return null;
  if (!env.STRIPE_RESTRICTED_KEY) throw new Error("STRIPE_RESTRICTED_KEY missing");
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions/" + id, { headers: { Authorization: "Bearer " + env.STRIPE_RESTRICTED_KEY } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("Stripe API " + r.status);
  const session = await r.json();
  return isVipSession(session, env) && session.payment_status === "paid" ? session : null;
}

async function vipPaid(request, env) {
  let d;
  try { d = await request.json(); } catch (e) { return new Response("Bad JSON", { status: 400 }); }
  try { return json({ paid: !!(await vipSession(d && d.session, env)) }); }
  catch (err) { console.log("masterclass-vip-paid error", String(err)); return new Response("Stripe error", { status: 502 }); }
}

// ---------------------------------------------------------------------------------------------
// MASTERCLASS ANSWERS (17 Dec 2026): the three questions on /masterclass/thanks, and the four on /masterclass/vip-thanks.
// Saves the answers on the person's EXISTING MailerLite contact, only if they are in the masterclass group
// (it never creates a contact). Fields: mc_role (its own field since 30 Dec: the survey and /party use "role"), mc_excited, mc_challenge, and for VIPs mc_vip_question.
// From vip-thanks the paid Stripe checkout says who it is, so no email is needed; if the webhook hasn't added that
// buyer yet, they are added here first.
const MC = {
  group: "207095068293596876",
  fields: { role: "mc_role", excited: "mc_excited", challenge: "mc_challenge" },
  vipFields: { vipq: "mc_vip_question" },
};

async function masterclassAnswers(request, env) {
  if (!env.MAILERLITE_API_KEY) return new Response("Not set up", { status: 500 });
  let d;
  try { d = await request.json(); } catch (e) { return new Response("Bad JSON", { status: 400 }); }
  let paid = null;
  if (d.session) {
    try { paid = await vipSession(d.session, env); }
    catch (err) { console.log("masterclass-answers Stripe error", String(err)); } // go on with the email from the page
  }
  const email = (paid && vipEmail(paid)) || String(d.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return new Response("Bad email", { status: 400 });
  const fields = {};
  for (const [k, key] of Object.entries({ ...MC.fields, ...MC.vipFields })) {
    const v = String(d[k] || "").trim().slice(0, 1000);
    if (v) fields[key] = v;
  }
  if (!Object.keys(fields).length) return new Response("Nothing to save", { status: 400 });
  const look = () => fetch(ML_API + "/subscribers/" + encodeURIComponent(email), {
    headers: { Authorization: "Bearer " + env.MAILERLITE_API_KEY, Accept: "application/json" },
  });
  const inGroup = (c) => (c.groups || []).some((g) => String(g.id) === MC.group);
  let r = await look();
  if (!r.ok && r.status !== 404) return new Response("MailerLite " + r.status, { status: 502 });
  let sub = r.ok ? (await r.json()).data || {} : {};
  if (paid && !inGroup(sub)) {
    try { await vipAdd(paid, env); r = await look(); sub = r.ok ? (await r.json()).data || {} : {}; }
    catch (err) { console.log("masterclass-answers add error", String(err)); return new Response("MailerLite error", { status: 502 }); }
  }
  if (!inGroup(sub)) return new Response("Not found", { status: 404 });
  try {
    // Only save into fields that exist in MailerLite (new fields are created by Eji's yes, never here).
    const have = new Set(((await ml(env, "GET", "/fields?limit=100")).data || []).map((f) => f.key));
    for (const k of Object.keys(fields)) if (!have.has(k)) delete fields[k];
    if (Object.keys(fields).length) await ml(env, "PUT", "/subscribers/" + sub.id, { fields });
  } catch (err) {
    console.log("masterclass-answers error", String(err));
    return new Response("MailerLite error", { status: 502 });
  }
  return json({ ok: true });
}

async function verifyStripe(body, header, secret) {
  const parts = {};
  for (const kv of header.split(",")) {
    const i = kv.indexOf("=");
    if (i > 0) (parts[kv.slice(0, i).trim()] ||= []).push(kv.slice(i + 1).trim());
  }
  const t = parts.t && parts.t[0];
  if (!t || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false; // older than 5 minutes: refuse
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(t + "." + body)));
  const hex = Array.from(mac, (x) => x.toString(16).padStart(2, "0")).join("");
  return parts.v1.some((v) => safeEqual(v, hex));
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function json(o) {
  return new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const host = url.hostname;
    const path = url.pathname;

    if (path === "/api/stripe-webhook") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      return stripeWebhook(request, env);
    }

    if (path === "/api/masterclass-vip-paid") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      return vipPaid(request, env);
    }

    if (path === "/api/masterclass-answers") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      return masterclassAnswers(request, env);
    }

    if (host === "www." + HOME_HOST) return redirect(url, HOME_HOST);
    if (host === "www." + MAIN_HOST) return redirect(url, MAIN_HOST);

    if (host === HOME_HOST) {
      if (path === "/" || path === "/index.html" || path === "/home" || path === "/home.html") {
        if (COMING_SOON && !url.searchParams.has("preview")) return page(request, env, "/coming-soon");
        return page(request, env, "/home");
      }
      if (path === "/party" || path === "/party/") return page(request, env, "/party");
      if (path === "/party/thanks" || path === "/party/thanks/") return page(request, env, "/party-thanks");
      if (path === "/survey" || path === "/survey/") return page(request, env, "/survey");
      if (path === "/survey/thanks" || path === "/survey/thanks/") return page(request, env, "/survey-thanks");
      if (path === "/own-your-time.ics") return env.ASSETS.fetch(request);
      if (path === "/privacy" || path === "/privacy/") return page(request, env, "/privacy");
      if (path === "/own-your-2027" || path === "/own-your-2027/") return page(request, env, "/own-your-2027");
      if (path === "/own-your-2027/thanks" || path === "/own-your-2027/thanks/") return page(request, env, "/own-your-2027-thanks");
      if (path === "/own-your-2027.ics") return env.ASSETS.fetch(request);
      if (path === "/masterclass" || path === "/masterclass/") return page(request, env, "/masterclass");
      // VIP HIDDEN FOR NOW (Eji, 17 Dec): the VIP upgrade page only opens with ?preview (for Eji's test purchase);
      // everyone else goes to the free confirmation page. To show VIP again: delete the redirect line below.
      if ((path === "/masterclass/vip" || path === "/masterclass/vip/") && !url.searchParams.has("preview")) return Response.redirect(new URL("/masterclass/thanks", url).toString(), 302);
      if (path === "/masterclass/vip" || path === "/masterclass/vip/") return page(request, env, "/masterclass-vip");
      if (path === "/masterclass/thanks" || path === "/masterclass/thanks/") return page(request, env, "/masterclass-thanks");
      if (path === "/masterclass/vip-thanks" || path === "/masterclass/vip-thanks/") return page(request, env, "/masterclass-vip-thanks");
      if (path === "/masterclass.ics" || path === "/masterclass-vip.ics") return env.ASSETS.fetch(request);
      if (/\.mp4$/i.test(path)) return serveVideo(request, env, ctx);
      if (FILE.test(path)) return env.ASSETS.fetch(request);
      return redirect(url, MAIN_HOST);
    }

    // theownershipreset.com (and any other host, such as the workers.dev preview)
    if (path === "/" || path === "/index.html") return serve(request, env, "/leaders");
    if (path === "/home" || path === "/home.html") return redirect(url, HOME_HOST, "/");
    return env.ASSETS.fetch(request);
  },
};
