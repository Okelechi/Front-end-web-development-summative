# ALCHEMINEER

A BSE Specialisation Advisor for incoming Software Engineering students at
the African Leadership College of Higher Education, Mauritius (ALC).
ALCHEMINEER runs a ten-question assessment across five dimensions
(interest, problem solving, technical reasoning, work preference,
persistence), then recommends one of four tracks: AR/VR, Low-Level
Programming, Full-Stack Web Development, or Machine Learning. The results
page also gives a starting plan of three concrete next steps.

Built as a static site in HTML5, CSS3, and vanilla JavaScript (ES5-style).
No frameworks and no charting libraries.

## Live structure

```
alchemineer/
  index.html            Landing page: hero, how-it-works, intake form
  about.html            Why the tool exists
  explore-tracks.html   The four tracks and project ideas
  quiz.html             The 10-question assessment
  results.html          Profile, canvas radar chart, recommendation, plan
  contact.html          Author card and feedback form
  SPEC.md               Locked design decisions from the grilling session
css/
  style.css        Design tokens, reset, nav, footer, buttons, forms, seal
  landing.css      index.html only
  about.css        about.html only
  tracks.css       explore-tracks.html only
  quiz.css         quiz.html only
  results.css      results.html only
  contact.css      contact.html only
js/
  nav.js           Shared: seal logo, mobile nav, active link
  validation.js    Shared real-time form validation and regex library
  quiz.js          Question bank and quiz engine
  timer.js         setInterval / clearInterval countdown
  scoring.js       Category + track scoring, bounded speed streak
  results.js       Stored results, canvas radar, narrative, plan
  Contact.js       Feedback form wiring
assets/
  images/kelechi-placeholder.svg   Photo slot (replace before submission)
  audio/demo-break.mp3 (+ .ogg)    Original spoken narration for Q10
README.md
```

## Running it

No build step, no dependencies. Serve the folder with any static server:

```
cd alchemineer
python -m http.server 5500
```

Then open http://localhost:5500/

Google Fonts (Inter, IBM Plex Mono) load from a CDN. The landing hero
plays a vendored Lottie illustration via `js/vendor/lottie.min.js`
(lottie-web). That is the only third-party script. Quiz scoring, the
timer, validation, and the results canvas stay vanilla. The page still
works offline for everything except the font files.

## Two things to swap before you publish

1. **Contact photo.** `contact.html` currently shows
   `assets/images/kelechi-placeholder.svg`. Drop a real photograph into
   `assets/images/` and update the `src` on the author image. The circle
   uses `object-fit: cover`, so a portrait photograph will crop cleanly.
2. **GitHub link.** The "View on GitHub" button on `contact.html` still
   points at a placeholder URL. Update the `href` once the repository is
   public.

## Feature checklist (brief to implementation)

- **Real-time validation.** `validation.js`. Student email must match
  `initial.surname@alustudent.com` (e.g. `o.ojukwu@alustudent.com`).
  Contact uses a general email fallback. Also: Mauritius-style phone,
  student-ID, and letters-only name. Errors render into `.error-message`
  elements. No `alert()`.
- **Interactive media (2 of 3 types).** An SVG coordinate-selection
  hotspot (Q9, four regions) and a custom HTML5 `<audio>` question with
  play, pause, and replay controls (Q10).
- **Countdown timer and scoring.** `timer.js` drives a 5-minute quiz-wide
  countdown via `setInterval`. Warning at 60 seconds, danger at 15,
  lock overlay and auto-submit on expiry. `scoring.js` computes five
  category percentages plus track-affinity totals. A speed streak adds
  at most +1 affinity point per decisive answer and cannot change who
  ranks first.
- **Canvas.** `results.js` draws a five-axis radar chart on
  `results.html` with the plain 2D context. Device-pixel-ratio scaled.
  No charting library.
- **Starting plan.** Three next steps for the recommended track, plus a
  close-second note when the runner-up sits within 8% and interest
  supports it.
- **Documentation.** Every CSS and JS file is commented block by block.

## Data and privacy

Everything is client-side. The intake form, quiz results, and feedback
form write to `localStorage` only. Nothing leaves the browser.

## Academic notes

See `SPEC.md` for the locked design decisions. A Sources and AI
Transparency draft will sit alongside the repository for submission.
The spoken narration in `assets/audio/demo-break.mp3` is original
speech generated for this project (see that document).
