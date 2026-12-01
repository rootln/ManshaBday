# A Little World Made Just For You

A birthday surprise for Mansha, from Ayush. It's three files (`index.html`, `style.css` and `script.js`) plus the song, with no build step and no dependencies. Fonts load from Google Fonts.

## Put it online with GitHub Pages

1. Create a new repository on GitHub. It must be public, unless you have GitHub Pro.
2. Upload `index.html`, `style.css`, `script.js` and the song (`Aaya Karo - R DYNO Lyrics.mp3`) to the root of the repository, all in the same folder.
3. Go to **Settings → Pages**, set **Source** to "Deploy from a branch", pick `main` and `/ (root)`, then save.
4. After a minute the link appears at the top of that page, something like `https://username.github.io/repo-name/`. That's the link to send her.

## Make it personal

Everything you'd want to change is in the `CONFIG` block at the very top of `script.js`:

| What | Where in CONFIG |
| --- | --- |
| Names | `herName`, `fromName` |
| The letter (it types itself out) | `letter.greeting`, `letter.paragraphs`, `letter.lastLine`, `letter.closing`, `letter.signature` |
| The reasons deck | `reasons` (any number works; the title and the heart update themselves) |
| Birthday wishes in the lanterns | `wishes` |
| Your own song | `musicFile` |
| WhatsApp "Reply" button on the last screen | `replyWhatsApp` (digits with country code, e.g. `919876543210`) |

### Music

The site plays `Aaya Karo - R DYNO Lyrics.mp3` from the same folder as `index.html`, at half volume. It fades in over 6 seconds, fades out over the last 7 seconds, then starts again. `musicVolume`, `musicFadeIn` and `musicFadeOut` in `CONFIG` change this. If the file can't be found, the site falls back to a built-in Happy Birthday music box, so check the file name matches exactly.

Music starts when she taps "Open your surprise", because browsers don't allow sound before a tap. There's a mute/unmute button in the top-right corner. On iPhone, the silent switch can still mute it.

### The zoom-out

The fifth screen zooms out from Ayush to Earth, Jupiter, the Sun, the Solar System, the Milky Way, the observable universe and the multiverse, then puts all of it beside a heart. The words for each step are in `STAGES` inside `script.js` (search for `The Milky Way`). Tap "Zoom out", tap the picture, scroll, or use the arrow keys.

## Little details she might find

- The sky is a live cloud scene that turns to dusk for the finale.
- A shooting star crosses the sky every so often.
- Tap the heart made of stars on the first screen.
- Double-tap any empty space to get a burst of hearts.
- Swipe the reason cards away. Once all of them are read, they gather into a heart.
- The 1,321 Earths fill Jupiter one by one, and 1,000 Jupiters fill the Sun.
- Press and hold "Send hearts" in the garden.
- The candles can be blown out by blowing into the microphone.
- If she switches tabs, the tab title asks her to come back.
- Most of the fireworks burst into hearts.

## Credits

The cloud sky is adapted from Aceternity UI's Cloud Shader, rewritten in plain JavaScript so the site needs no build step.

The last screen ends with "Made with love by Project Arthouse". To remove it, delete the `<p class="credit">` line near the end of `index.html`.
