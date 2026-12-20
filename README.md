# QuietSeat

**Find a quiet study seat, without the wandering.**

Built for **Cosmo Hacks 2026** — theme: *Tech for Student & Community Life* ·
College/University division · solo entry by Yunze Yu.


## The problem

During exam weeks, students burn 15–30 minutes walking between the library,
the student center and department study halls, only to find every seat taken
or the room too loud to concentrate in. Seat availability is invisible until
you physically arrive.

## What QuietSeat does

QuietSeat is a crowd-reported study-space board for a campus or neighborhood:

- **Live-ish occupancy** — each space shows free seats, how full it is, its
  noise level, walking time and opening hours.
- **A transparent recommendation score (0–100)** — seat availability (45),
  quietness (25), walking distance (20) and report freshness (10). The best
  pick is highlighted at the top.
- **Ten-second reports** — anyone can report how many people are in a room
  and how loud it is. Reports are *blended* into the current estimate
  (65% weight) instead of overwriting it, so one wrong report cannot flip a
  room, and every estimate carries a confidence value that decays as the
  report ages.
- **Filters that match real decisions** — open now, has free seats, quiet
  only, power outlets, group friendly, plus search and four sort orders.
- **Best time to go** — each space carries a typical-day occupancy curve
  (peak hour + peak fullness); the card shows the quietest upcoming hour
  today ("usually emptiest around 19:00, ~25% full") so you can time the
  trip instead of only reacting to right now. Built during the Cosmo
  Hacks 2026 build window.
- **Community growth** — add your own study space (a dorm lounge, a community
  hall annex, a garden pavilion) in one form.
- **Private by default** — no account, no tracking; demo data lives only in
  your browser's `localStorage`.

## Run it

No build step, no dependencies. Either open `index.html` directly, or serve
the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Test it

The scoring, filtering and report-blending logic lives in `logic.js`, shared
between the browser and Node:

```bash
node --test
```

## How it was built

Plain HTML, CSS and vanilla JavaScript — deliberately dependency-free so any
student can open it, read it and fork it for their own campus. The seed data
is illustrative demo data (eight typical campus/community spaces); a real
deployment would back the same UI with a shared database so reports sync
across students.

**AI disclosure (per Cosmo Hacks rules):** AI tools were used to help design,
write and test this code. The project idea, scope and final decisions are the
author's, and the author can explain how every part works — the scoring
weights and the report-blending approach are documented above and in
`logic.js`.

## Roadmap

- Shared backend so reports sync across devices in real time
- Per-space hourly patterns learned from real report history (today's
  curve is a typical-day model, not yet learned)
- Exam-week mode with queue estimates
- Accessibility details per space (step-free access, lighting, desk height)

## License

MIT — see [LICENSE](LICENSE). Copyright © 2026 Yunze Yu.
