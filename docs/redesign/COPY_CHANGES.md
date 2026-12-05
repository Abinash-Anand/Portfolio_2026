# Copy changes for the dashboard (Phase F)

The live site is built from the dashboard's published content, so the repository changes below reach
`abinashanand.de` only when the same text is entered in the dashboard and published. Every item is the owner's
call; the wording comes from the approved prototypes (`portfolio-concepts.html`, First screen B and Projects A) and
the audit's copy table.

| Dashboard place | Field | Live (repository before F) | Proposed (now in `portfolio.json`) | Why |
| --- | --- | --- | --- | --- |
| Site content → Person | Statement | Full-stack engineer. I build web products end to end: interface, API, data and deployment. | I build web products end to end. | Prototype B: three lines at 1440; the role is already in the line above it. |
| Site content → Person | Summary | 3 engineering roles since 2023 · Angular, React, NestJS, PostgreSQL · M.Sc. Software Technology, HFT Stuttgart (2027). Open to full-stack roles in Germany. | Angular, React, NestJS, PostgreSQL. 3 roles since 2023. M.Sc. at HFT Stuttgart. | One facts line; availability follows it. |
| Site content → Contact | Availability | Open to new opportunities | Open to full-stack roles in Germany. | Ends the hero's facts line (no separate availability line in B). |
| Projects → SynthGraph | Outcome | Traces model behaviour back to its training data and records the lineage through evaluation. | Traces a misbehaving model back to the data that trained it. | Prototype wording; outcome first. |
| Projects → ParkRabbit | Outcome | Replaces polling with pushed events, cutting client-side resource consumption by 35%. | Parking management where services talk through events, not polling. | Prototype wording; the 35% moves to the headline result. |
| Projects → ParkRabbit | Headline result | 500+ · concurrent state updates | 35% · less client-side load after replacing polling | As in both prototypes; 500+ then shows in the results row instead. |
| Projects → Eber | Outcome | Adds live ride tracking and an admin dashboard with ride history, filtering and CSV export. | Ride booking with live trip tracking, Stripe payments and an admin dashboard. | Prototype wording. |
| Site content → Results | Order | 230+, 500+, 35%, 40%, 25%, 30%, 15%, 200+, 10+, 100% | 40%, 35%, 230+, 500+, 25%, 200+, 30%, 15%, 10+, 100% | Home shows the first six, strongest first; "100% test suite passing" is no longer shown. |
| Site content → Sections → How I engineer | Note | Each mark opens the project where the work happened. | (empty) | There are no marks any more (F.5). |
| Site content → Pages → Projects | Intro | Every project, with the problem, the decisions and what shipped. | Every project: the problem, the decisions, the result. | Drops the third "shipped" (audit M6). |
| Navigation / Pages → Projects | Label, eyebrow | Work | Projects | Done automatically by API migration 0013 when the label was still "Work". |

Still open for the owner (audit M6): "Book a conversation" and the Capabilities section read as freelance offers;
keep or reword for a job search. The footer can add "Download CV" once a CV is uploaded (O.2).
