# Page format - landing pages and sales pages (Eileen's frame)

*Agreed 8 Dec 2026. Applies to every page on ejiezestenlund.com: the home page, event sign-up pages (People Party), the Ask survey, paid workshop pages (Own Your 2027), the masterclass ticket page, VIP upgrade and thank-you pages. One look for all; only the content changes.*

**Design system (colours, fonts, building blocks):** "Eji Eze Stenlund" design system artifact, https://claude.ai/artifact/LLunsGXKJsn5swR43v55qh
**Approved example:** Party page preview, https://claude.ai/artifact/F3dLh5duogDdVfp4eEXwpc

## Why this format

Modelled on Eileen Wilder's SuperNova challenge page, with the shared opening of Myron Golden's and Daniel Priestley's pages: one centred column, a video near the top, nothing in the margins, a button always in reach. Vishen Lakhiani's rule sits on top: every ad goes to its own page with the same words, picture and voice, and the page has four parts: the ad's promise word for word, proof, one next step with one button, doubts answered and the button again.

## One shared design file (29 Dec 2026)

- **Every new page uses `public/page-frame.css` and never its own copy of the design.** It holds the parts all pages share: colours, type, hero with the blurred stage photo, video frame, button, credentials row, sticky join bar, thank-you hero and footer. `public/page-frame.js` runs the sticky bar and the films. A page's own `<style>` holds only what no other page has. To change the look, change the shared file, not one page.
- **Films on pages start by themselves without sound**, play once and keep their normal controls, with a "Tap for sound" button that starts the film from the beginning with sound and then disappears. For visitors who have asked for reduced motion, the film doesn't start by itself.
- **A film never talks on after the reader has left** (30 Dec): it stops when the page is closed or hidden, and when the reader goes to the form or opens the pop-up. It never starts again by itself. `page-frame.js` does this for our own films; /masterclass does it for its YouTube film.
- **When `page-frame.js` changes, raise the number after `?v=`** where a page loads it, so nobody gets an old copy.
- **An upright film sits whole in the 16:9 frame**: centred, never cropped, the frame's navy gradient at the sides, no blurred copy. On phones the frame itself becomes 4:5, made smaller to fit the screen height.
- **The main button is visible without scrolling on computer and phone.** Check at 1920x950, 1366x650, 390x700 and 360x640. On /survey and /masterclass the credentials are in the first view too at 1536x730 and 1440x800, and on /masterclass also at 390x740 (30 Dec): the film gets smaller to make room (`--rest` on /survey). On /masterclass the top bar, hero and credentials fill exactly one computer screen (1 Jan 2027): on taller screens the film grows first (up to 1280px), then the space between the parts. On /masterclass/vip the whole button shows on computers from 720px high. While the cookie banner covers it, the sticky bar shows above the banner.
- /survey and /survey/thanks use the shared file and are the example to copy. /party, /masterclass and /own-your-2027 were built before it and still have the same values inside the page.

## The frame (every page)

1. **Top bar** (events and real deadlines only): date, the three cities (12:00 New York · 17:00 London · 18:00 Stockholm) and a live countdown to the real start. Never on the home page; never a fake timer.
2. **Stage hero:** the stage photo (eji-hero-bg.jpg, Eji speaking with a microphone) as background, lightly blurred (about 4px) under a navy layer (rgba(14,25,64,.70)). Centred: eyebrow ("Hosted by Eji Eze Stenlund"), headline (the ad's words, word for word; a name with a subtitle sits on two lines, e.g. "Own Your Time" large and "A Virtual Get-Together" smaller in peach, never broken mid-phrase), one line on who it's for and the payoff, the video (16:9, rounded), the primary button, a small note (free · 60 minutes · online, or the price). /survey has its gift line there instead ("🎁 Your gift: …", one line, 15px). /masterclass has no note: the headline is on one line on computers (56px) and two on phones, the short text sits between the film and the button, and place and length stand under "When".
3. **Credentials row** right under the hero's button (compact on phones on /masterclass), in place of Eileen's "As seen with": 20 years of leadership · 15–20 teams built and improved · Founder of two ventures · Completed Martha Beck Life Coach Training. No logos or client names without Eji's yes (options: SAFe Program Consultant; Skandia, Alecta, Länsförsäkringar).
4. **Hook:** one short line in Fraunces that says what they get, not what it isn't (party: "For one hour, your time belongs to you."), then two short paragraphs.
5. **Proof:** real quotes only (for example LinkedIn recommendations, with permission). Until there are any, leave it out or use "What you'll leave with". Never invented testimonials, numbers or results.
6. **The page's own blocks** in Eileen's order (see the page types below).
7. **Letter from Eji:** her portrait (eji-about.jpg) on the left, on the right "From: Eji Eze Stenlund / Location: Stockholm, Sweden", "Hi friend," a short letter in her own words, signed "Eji" in Allura. Stacks on a phone.
8. **Sign-up form or tickets** on a navy band (MailerLite form embedded; tickets open the same form).
9. **FAQ** (real objections), then the **closing band** (one sentence and the button again), ending with a quiet contact line: "Questions, or curious about working with me 1:1? Write to me at eji@ejiezestenlund.com".
10. **Sticky join bar** fixed to the bottom once the reader scrolls past the hero; full-width button on a phone; hides while the form is on screen. Same button wording as the page.

## Page types (which blocks go in step 6)

| Page | Blocks after the hook | Teachers |
| --- | --- | --- |
| **Free event** (People Party) | The feel of the evening (Connection · Perspective · Space, one line each, no fixed agenda) · Who it's for · Letter · Form · FAQ (free? my time zone? the link? prepare anything? bring a friend?). No "is this a sales webinar?": Eji gently invites to the next step | Eileen, Vishen, Daniel (3 steps) |
| **Paid workshop** (Own Your 2027) | Myron's "it's not you, it's how it's set up" hook · What you'll gain (3 outcomes) · three curiosity teasers (names only) · Before/after · Who it's for ("If you…") · "But what if…" objections · Letter · price box with the Stripe button and any guarantee · FAQ | Myron, Eileen, Daniel (price box, middle option marked) |
| **Masterclass ticket page** | Eileen's blueprint: the interview video as the main element · Before/after · "You'll leave knowing" (three numbered boxes) · What, when (with place and length) and why · "What we'll explore": themes titled as identity shifts, three bullets each, no numbers, because it isn't a schedule (origin story · the system by name only · internal objection · external objection) · Meet your host / Letter · Proof · Tickets (free and VIP side by side, VIP marked) · FAQ · last call. Then the VIP upgrade page (on phones the whole button is in view at 390x660, with "VIPs come ready…" below it; a small help line under the button) and two confirmation pages | Eileen |
| **Survey** (Ask) | Short hero, 3–5 open questions in the form, thank-you with the next party | Levesque, Vishen |
| **Home page** | No countdown. Who Eji helps · What she helps leaders with · Letter · 1:1 coaching and mentoring · What's on now (party, workshop, masterclass cards) · closing band. Sticky bar: "Book a conversation" (or the next event) | Vishen, Eileen |
| **Thank-you** ("You're in!") | The details in all five cities (9:00 Los Angeles · 12:00 New York · 17:00 London · 18:00 Stockholm · 21:00 Dubai) · add to calendar · next step (join, survey or VIP upgrade) · bring a friend. The Meta Lead fires here. Error messages in a form stand right above its Send button, in clay, 16px and semi-bold, and are scrolled into view | Eileen |

## Look and type

- Colours: navy #0e1940 (hero, bands), deep #16245a (headings), ink #18213b (text), paper #f7f4ef (page), surface #fffdfa (cards), blush #f8ece4 (soft band), clay #9c4a2a (the one primary button, hover #a9532f), peach #f3c9a8 (eyebrows on navy).
- Fonts (Google Fonts): Fraunces 400 for headlines, Inter for text, Allura once per page (signature).
- Centre headlines, short lines and buttons; keep paragraphs left-aligned inside the centred column (max about 720px). Pill buttons, 16px corners.
- Copy Eileen's structure, not her loudness: calm colours, no capital-letter shouting, no gold or purple.

## Copy rules

- The headline is the ad's headline, word for word. One action per page, the same button wording everywhere ("Count me in", "Save my seat").
- Never "overwhelm" or "struggling"; never "Inside-Out"; no grief story in sales pages; never link low points to the bank; leaders broadly, not founders only; the audience is the hero, Eji the guide.
- Real deadlines and real proof only; no crossed-out prices never charged; no income claims.
- New wording Eji hasn't approved is marked "Draft wording" in previews.
- **Voice for a market ready to invest (8 Dec):** speak to people who have already built something meaningful and want a different experience of success, never to someone failing. "You've built something meaningful. Imagine what's possible when your time feels like your own", not "your life is too much, let me help you manage it". Words to use: freedom, growth, confidence, ambition, ownership, impact, possibility, choice, time, clarity, fulfilment. Swaps: overwhelmed leaders → ambitious leaders; struggling to keep up → ready for their next level of growth; feeling stuck → ready to move forward; managing stress → leading with clarity and confidence; coping with demands → creating capacity for growth; doing less → making room for what matters; relief ("leave lighter", "no one needing you", "reclaim") → possibility. Invite desire with "Imagine…" and "explore", never promise a result. Frame events as "an hour to invest in yourself". Qualify through identity, aspiration and mindset with "This is for you if" (leader, founder or business owner · want to keep growing while creating more freedom in how you spend your time · value your own development and enjoy learning with others): an invitation into a possibility, not a test to belong. Free events have no "not for you" list; paid and application pages (Own Your 2027, masterclass VIP, VIP Day) may add one gently. Sign-up forms ask "What best describes your role?" (Founder or business owner · Senior leader or executive · Manager or team leader · Other) and an aspirational question ("What would you love to make more room for in 2027?").

## How a page gets built

1. Write the copy (the ad first, then the page in the ad's words) in chat; Eji approves.
2. Build a preview in chat from this format and the design system; Eji checks it on her phone.
3. Hand over to Claude Code with this file: it builds the page in the website repo (Eji1980/website, pictures in /public), embeds the MailerLite form, puts the Meta pixel in the page and the Lead on the thank-you page, and shows Eji a preview before publishing.
4. Before publishing: run the Conversion Killer Auditor and fix the top three.
