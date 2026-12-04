# Vivah Ceremony Guide

A simple, read-only app that shows mantra texts, audio, video and pictures for the Hindu wedding ceremony, **step by step**, in a large, easy-to-read layout for the priest.

There are no accounts, uploads, database or server to configure.

## Adding ceremony content

Each ceremony step is a **numbered folder** inside `frontend/src/library/ceremony/`:

```text
frontend/src/library/ceremony/
  01-ganesh-puja/
    01-ganesh-vandana.txt      ← mantra text (shown first, in large letters)
    recitation.mp3             ← audio player
    kalash-setup.jpg           ← picture
  02-kanyadaan/
    ...
  03-saptapadi/
    ...
```

- The **folder number** sets the order of steps; the rest becomes the step name (`02-kanyadaan` → "Kanyadaan").
- Inside a step, texts show first, then pictures, audio and video. To set your own order, start file names with a number (`01-…`, `02-…`).
- Write file and folder names with dashes instead of spaces; they become the titles the priest sees, so make them meaningful.
- **Mantras work best as `.txt` files** (save as UTF-8 so Devanagari displays correctly). PDF also opens in the app. Word files (`.doc`, `.docx`) **cannot** be shown in a browser — save them as PDF or TXT first.
- Prefer MP3 for audio and MP4 for video; these play on every phone.

Files in `documents/`, `images/`, `audio/` and `video/` (not inside a step) appear under **"All other files"** on the home screen.

## Start

1. Run `npm run setup` once to install the frontend dependencies.
2. Run `npm run dev` and open the local URL shown in the terminal.
3. To open it on a phone or tablet on the same Wi-Fi, run `npm run dev:phone` and open the "Network" URL it prints.

Run `npm run build` to create a production build in `frontend/dist/` that can be hosted on any static web host (recommended for real use: it is faster, and over **https** the screen-stay-awake feature works).

## Microphone features need https

Voice search and recording use the microphone, which phone browsers only allow on a
secure (**https**) address. `npm run dev:phone` already serves https on your network:
the first time, the phone shows a "connection is not private" warning — tap
**Advanced → Proceed** (it is your own computer). A real hosted copy (Netlify, Vercel,
GitHub Pages…) is https automatically and has no warning.

Voice search uses Google's speech service, so it needs internet. Everything else works offline.

## Install on the phone (works without internet)

Open the hosted (built) app in Chrome on the phone → ⋮ menu → **Add to Home screen**.
It then opens like an app, and after the first visit all mantras, audio and pictures
are saved on the phone, so it works in the temple without internet.
(Offline mode is only active in the built app, not with `npm run dev`.)

## What the priest can do

- **Big type icons** on the home screen — 📜 Texts, 🖼️ Pictures, 🔊 Audio, 🎬 Videos, 🎙️ My recordings — open every file of that kind (straight to the file if there is only one).
- **🎤 Voice search** in English or हिंदी. Search also looks *inside* mantra texts, e.g. "वक्रतुण्ड" finds the Ganesh Vandana.
- **🎙️ Record** a mantra from any step (saved with that step) or from "My recordings". Recordings stay on that phone; **⬇️ Save to phone** keeps a permanent copy that can be shared on WhatsApp. Delete always asks first.
- **⏬ Auto-scroll** slowly scrolls a mantra hands-free (Slow / Medium / Fast); touching the screen pauses it.
- Audio/video **Slow / Normal / Fast** speed and **🔁 Repeat**.
- At the top of a step, icon buttons jump straight to that step's text, picture, audio or video.
- Tap a step → read the mantra in large text; big **Previous / Next** buttons at the bottom.
- **A− / A+** change text size; 🌙 / ☀️ switch night/day mode. Both are remembered.
- **Continue where you left off** returns to the last step opened, even after closing the browser.
- **Full screen** hides browser bars; the screen stays awake while a step is open (https or localhost only).
- The phone's Back button goes back inside the app.
- Arrow keys ← → change steps on a laptop or presentation clicker.
