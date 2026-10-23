# Facilitator Lens

A simple web tool that reviews **facilitator effectiveness** from meeting transcripts.

## What it measures

- Time awareness and pacing cues
- Redirecting tangents and staying on track
- Summarizing and aligning the group
- Open vs closed questions
- Closing wrap-up (next steps, final questions — not a rushed end)
- Balance of facilitator vs group talk time

## Run locally

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Transcript format

Best results with speaker labels and optional timestamps:

```
10:05 Alex: Welcome — we have 30 minutes today.
10:06 Priya: I wanted to raise the timeline.
```

You can paste text or upload a `.txt` or `.pdf` file. Analysis runs entirely in the browser.

## Build

```bash
npm run build
npm run preview
```
