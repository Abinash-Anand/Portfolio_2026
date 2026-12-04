# UX audit findings (2026-12-04)

Text version of `portfolio-ux-audit.html` (same findings, without screenshots) for agents. Desktop 1440 px and
phone 390 px, real content from `portfolio.json`. Tasks in `redesignTaskList.md` cite these IDs.

## H1 · High · The first screen shows who you are, but no proof and no next step

**Recruiter job:** in 5 seconds, know role, level, location, availability and where to look next.

**Works:** big confident statement, name, role, location, a real portrait. The identity is distinctive.

**Doesn't:** no project, number, company or result above the fold; the only action is “Scroll to explore”. “Open to new opportunities” appears only in the contact section, about 16 screens down. There is **no CV link anywhere** (the CV is not set in the content).

**Fix:** add a one-line proof row (current focus, years, one result), an availability line, and two actions: *See projects* and *Download CV*. Upload the CV in the dashboard (Site content → CV link).

## H2 · High · On desktop the project list shows only names

**Recruiter job:** scan what you built, the result, and the stack, in about 10 seconds.

**Doesn't:** on desktop each row shows the name, a 10 px grey category and year, and an abstract diagram. The summary and “View case study” appear only on hover. Phone shows them, desktop hides them. No row shows a result (e.g. *230+ automated tests*, *35% less client load*), your role or the stack. Rows also stack while scrolling, so 4 projects take 3.5 screens.

**Fix:** every row always shows a one-line outcome, the headline result, role and 3–4 key technologies (Phase 2, Projects).

## H3 · High · FounderX has no content

FounderX has no category, summary, year or highlights, so it renders as a bare name and an empty column in the matrix. One empty project weakens the other three.

**Fix (content):** complete it in the dashboard, or hide it until it is ready (Projects → Shown on site).

## H4 · High · “Every layer, with evidence” shows no evidence

Every mark in the matrix is outlined (“worked on, evidence to come”) because no highlight is tagged with a discipline yet. On phones the list repeats “— Worked on, evidence to come” about 20 times. The heading promises proof and the section shows none, which costs credibility.

**Fix (content, 10 min):** in each project, give your best highlights an evidence level and a discipline. **Fix (design):** Phase 2, Evidence.

## H5 · High · Bug: on /projects the heading overlaps the navbar (desktop)

The projects section's negative top margin (meant to slide the home page's list over the hero) also applies on the /projects page, so the page title sits under the navigation. Quick fix in the build phase.

## M1 · Medium · Motion makes the page 54% longer

Desktop home page: **17.2 screens** with motion, **11.2** with reduced motion. 106 scroll-linked layers in 58 scenes, plus sticky blocks: hero, stacked project rows, the stepped experience timeline (3.7 screens for 3 roles), education and contact. Each effect is well made, but together they make a busy reader scroll 6 extra screens.

**Fix:** keep one signature motion moment (recommendation: the hero to project-list transition), make the experience timeline a plain readable list, drop sticky education and contact.

## M2 · Medium · Faded headings read as disabled

Scroll-linked opacity leaves headings and rows at about 40% whenever they are not centred; in the screenshots, section titles and project names are often grey. That reads as disabled and lowers contrast while reading.

**Fix:** fade in once on entry, then stay at full strength.

## M3 · Medium · Your strongest numbers are the smallest text

“40% faster initial load”, “25% faster real-time sync”, “30% less server overhead”, “200+ records processed” are shown at 10–11 px in grey under each role. These are what hiring managers look for.

**Fix:** lead each role with its 2–3 numbers set large (Phase 2, Evidence B).

## M4 · Medium · The stack wall has no hierarchy

33 equal tiles: TypeScript weighs the same as Twilio. Where each was used is shown only on hover, which touch screens cannot do.

**Fix:** group by depth (daily, worked with, familiar) and show where it was used inline (Phase 2, Evidence C).

## M5 · Medium · The case study opens with an unfinished-looking visual and a wall of text

The overlay opens with a large grey box containing a small diagram, then a 44 px multi-line paragraph. A hiring manager wants a 10-second summary first.

**Fix:** open with a summary block (problem, your role, stack, result, links), then the chapters; make the architecture diagram full width and readable.

## M6 · Medium · The copy repeats itself and speaks to clients, not employers

“Shipping/shipped” appears in the hero, Products and Experience headings. “Capabilities: What I can own end to end”, “Discuss a project” and “Book a conversation” read like a freelance agency, while the hero says M.Sc. student. Decide the audience: for a job search, speak to employers. See the copy table below.

## M7 · Medium · Education years read as two numbers

“2020” and “24” stack on two lines and read as separate numbers. Use “2020–2024” and “2025–2027 (expected)”.

## L1 · Low · Instructions the interface shouldn't need

“Scroll to explore”, “Hover or focus to see where each technology has been used”, “Scroll to change year”. If content needs instructions, show it directly; “hover” is misleading on touch screens.

## L2 · Low · Inconsistent section labels

Sections 01–05 are numbered and the newer ones are not; the eyebrow says “About / Engineering” while the nav says “About”. Use one rule: drop the numbers (they are not a sequence a reader needs).

## L3 · Low · Filler line in the footer

“Built with restraint. Shipped with intent.” says nothing a recruiter needs. Replace it with location, availability and the CV link, or remove it.

## Copy table (current → proposed)

Task A.2 applies these. Proposed copy is a recommendation; the owner may change it in the dashboard.

| Where | Now | Proposed | Why |
| --- | --- | --- | --- |
| Hero statement | Owning and shipping scalable, reliable web products end to end. | Full-stack engineer. I build web products end to end: interface, API, data and deployment. | Says who and what in plain words; keeps the end-to-end claim. |
| Hero summary | M.Sc. Software Technology student and full-stack software engineer building web products across frontend, backend, data, testing, and deployment. | 3 engineering roles since 2023 · Angular, React, NestJS, PostgreSQL · M.Sc. Software Technology, HFT Stuttgart (2027). Open to full-stack roles in Germany. | Proof and availability in one glance. |
| Hero action | Scroll to explore | See projects · Download CV | Verbs that say what happens. |
| Projects heading | Products I've built and shipped. | Selected work: the problem, the decisions, the result. | Removes the third “shipped”; promises what the rows deliver. |
| SynthGraph row | A data lineage system that links synthetic-data generators, datasets, training runs and evaluations into one traceable graph. | Traces a misbehaving model back to the data that trained it. NestJS, PostgreSQL, Python SDK · 230+ automated tests in CI. | Outcome first, then stack and proof. |
| ParkRabbit row | An event-driven parking management system in which backend services communicate through RabbitMQ and push notifications to users over WebSockets. | Event-driven parking system: 500+ concurrent updates, 35% less client load after replacing polling with pushed events. RabbitMQ, WebSockets. | Numbers are the hook. |
| Eber row | A full-stack ride-booking platform with live trip tracking, Stripe payments and an admin dashboard. | Ride-booking platform built end to end at Elluminati: live tracking, Stripe payments, admin dashboard. Angular, Node.js, Socket.IO. | Adds context (where) and stack. |
| Experience heading | What I've owned and shipped. | Where I've worked. | Plain; the roles and numbers carry the weight. |
| Capabilities heading | What I can own end to end. | Where I add the most. | Employer-facing; no agency tone. |
| Service button | Discuss a project | Talk about a role | Matches a job search. |
| Stack note | Hover or focus to see where each technology has been used. | (remove: show usage inline) | No instructions needed. |
| Footer | Built with restraint. Shipped with intent. | Stuttgart, Germany · Open to full-stack roles · Download CV | Useful instead of decorative. |

## Hand checks for the owner (physical devices)

1. Scroll the home page top to bottom on your laptop trackpad and on your phone: note any stutter, jump or moment you lose your place.
2. Flick fast through the project list and the experience timeline: do rows or years ever skip?
3. Open and close a case study on the phone; scroll inside it with one thumb.
4. Turn on Reduce Motion (Windows: Settings → Accessibility → Visual effects → Animation effects off; iPhone: Accessibility → Motion) and check everything is still readable.
5. Time yourself: from opening the site, how many seconds until you can name one project result?
