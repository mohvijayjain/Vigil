# Sentinel-AI: launch video plan

**What it is:** a self-healing ML pipeline. A production model that notices drift, retrains itself, and only ships the new model if it passes every validation gate. An AI assistant explains each decision.
**For:** ML engineers and the hiring managers / interviewers who want proof you can run models in production, not just train them.
**What sets it apart:** it knows when *not* to ship. A Challenger that is better on average but worse at JFK gets rejected, and the assistant can tell you why from the record.
**Hook:** a drift line climbing through WAIT → MONITOR → ALERT → RETRAIN. "Your model is drifting. Nobody's watching."
**Punchline:** retraining is the easy part; the gates are the point. The Challenger is REJECTED and the Champion stays.
**Tone:** `default`, leaning polished: clean, confident, a little dry. Soft dip-through-ivory transitions.
**Share caption:** see `share-copy.txt`.

## Visual identity (from `web/src/index.css`)
Ivory & Teal: page `#fafaf7`, surface white, lines `#e5e2da`, ink `#1c1917`, accent teal `#0f766e`, status colours good/warn/serious/critical. IBM Plex Serif headings, IBM Plex Sans body. The video compiles the project's own `index.css` through its own Tailwind/Vite, and mirrors the real component markup (`Card`, `Stat`, `Badge`, `DetectorBreakdown`, the Retraining gates list, the Assistant chat) with their class lists copied from the source. The 960×540 stage is scaled 2× to 1920×1080.

## Data shown
The backend is off and the repo holds no recorded runs, so the run in the video is **illustrative**: detector scores 0.82 / 0.71 / 0.78 → weighted 0.775 (computed with the real 0.4/0.3/0.3 weights, which lands in the real RETRAIN band ≥ 0.75). The gate outcome and the assistant's answer are illustrative too. Real facts used: the four action bands, the detector weights, the four gate names and rules, the assistant's real example question, "800+ automated tests", the stack and the public GitHub URL. No personal data or hostnames.

## Music
120 BPM (beat 0.5 s, bar 2 s), D minor → F major lift, from frame 0. Soft kick, off-beat hats, plucked bass, warm pad, a bell arpeggio. Effects in key: soft noise swells into each cut, pitched ticks for gate checks, a low muted thud on REJECTED. 22 s = 44 beats = 660 frames at 30 fps.

## Storyboard (every cut on a beat)
| # | Time | Scene | On screen |
|---|---|---|---|
| 1 | 0.0–3.0 | Hook | "Your model is drifting." / "Nobody's watching." Drift-score chart draws through the four action bands; RETRAIN badge lands as it crosses 0.75. |
| 2 | 3.0–7.0 | Reveal | Shield logo, **Sentinel-AI**, eyebrow "Self-healing ML pipeline", the real hero line: "A production model that notices drift and repairs itself." |
| 3 | 7.0–11.0 | Detect | "Three detectors. One drift score." The real DetectorBreakdown card fills its meters; weighted overall counts to 0.775; action stat pops **RETRAIN**. |
| 4 | 11.0–15.0 | Heal | "Retrains itself. Ships only if every gate passes." The real validation-gates list ticks ✓ ✓ ✗ ✓; Segment gate fails (JFK); decision **REJECTED**, "Champion stays in production." |
| 5 | 15.0–19.0 | Explain | "Ask why. It answers from the record." Assistant chat: the real example question is typed and sent; the answer cites the Segment gate with [Source 1]. |
| 6 | 19.0–22.0 | Outro | Logo + "Detect. Decide. Retrain. Explain." Stack line, "800+ automated tests · live on AWS", github.com/mohvijayjain/Sentinel-AI. |
