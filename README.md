# Gistbe Interaction Demo

An audio-driven interaction component for commerce listings. Built with React, TypeScript, and Framer Motion.

## What it does

The component sits inside an auction lot card and gives buyers a fast, natural way to understand an item before deciding to bid. Clicking "Get the Gist" plays a short audio summary of the lot. After listening, the user gets a distilled text summary and clear next actions.

The interaction moves through three states:

- **Get the Gist** — idle, waiting for the user to initiate
- **Getting the Gist...** — audio loading and playing, with an animated waveform visualizer
- **Got the Gist** — audio complete, summary revealed, bid and navigation actions surface

## Tech stack

- React 18 + TypeScript
- Vite
- Framer Motion (state transitions, waveform animation, button interactions)
- Web Speech API (browser-native text-to-speech, no external service needed)

## Getting started

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Building for production

```bash
npm run build
```

Output goes to the `dist` folder. Deploy anywhere that serves static files — Vercel, Netlify, GitHub Pages.

## Project structure

```
src/
  GistbeCard.tsx   # Main component — all interaction logic and UI
  App.tsx          # Root, renders GistbeCard
  index.css        # Global styles and CSS variables
  assets/          # Icon images for the two CTA states
```

## Design decisions

**Audio is user-initiated.** The button sits quietly in the card with no auto-play or urgency cues. The user chooses when to listen, which matters because audio feels more intimate than text.

**The loading state is intentional.** There is a brief delay between tap and audio start. Rather than a spinner, the component shows a breathing waveform animation that signals something is being prepared rather than something is broken.

**Post-audio sequencing matters.** The summary and actions appear after a short pause once audio ends. Showing the CTA at the same moment as the summary collapses the confidence moment into a conversion moment — keeping them sequential preserves the user's sense of being informed before being prompted.

**Tooltips add context at the decision point.** Hovering Place Bid shows live social proof (watchers, last bid time, estimate position). Hovering Next Lot previews the upcoming item so skipping feels like an informed choice rather than abandonment.

## Notes

Audio is generated using the browser's built-in Web Speech API. Voice quality varies by browser and operating system. Chrome on macOS or Windows tends to produce the best results. The component automatically selects the most natural available voice.