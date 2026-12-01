# A Little World Made Just For You

A birthday surprise for Mansha, from Ayush. It's three files (`index.html`, `style.css` and `script.js`) with no build step and no dependencies. Fonts load from Google Fonts.

## Put it online with GitHub Pages

1. Create a new repository on GitHub. It must be public, unless you have GitHub Pro.
2. Upload `index.html`, `style.css` and `script.js` to the root of the repository.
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
| Photos on the string | `photos` (`src`, `caption`, `note`) |
| Your own song | `musicFile` |
| WhatsApp "Reply" button on the last screen | `replyWhatsApp` (digits with country code, e.g. `919876543210`) |

### Adding photos

1. Make a folder called `photos` next to `index.html` and put the pictures in it.
2. In `script.js`, fill in each slot:
   ```js
   { src: 'photos/first-date.jpg', caption: 'Our first date', note: 'The night I knew.' },
   ```
   `caption` is written on the print itself; `note` shows under the string when that photo is in the middle.
3. Any slot left as `src: ''` shows a hand-drawn illustration instead, so the gallery always looks finished.

Each photo starts dark, like a fresh instant print, and develops as it reaches the middle of the string. Square-ish photos look best on the prints. The full photo is always shown when she taps to open one.

### Music

With `musicFile: ''`, the site plays Happy Birthday on a music box, arranged in the browser, so no audio file is needed. It alternates a waltz and a flowing arpeggio version. When she blows out the candles, it moves up a key with a harmony line.

To use your own song instead, put an mp3 next to `index.html` and set `musicFile: 'our-song.mp3'`. If that file can't be found, the site falls back to the music box.

Music starts when she taps "Open your surprise", because browsers don't allow sound before a tap. There's a mute/unmute button in the top-right corner. On iPhone, the silent switch can still mute it.

## Little details she might find

- The sky is a live cloud scene that turns to dusk for the finale.
- A shooting star crosses the sky every so often.
- Tap the heart made of stars on the first screen.
- Double-tap any empty space to get a burst of hearts.
- Swipe the reason cards away. Once all of them are read, they gather into a heart.
- Press and hold "Send hearts" in the garden.
- The candles can be blown out by blowing into the microphone.
- If she switches tabs, the tab title asks her to come back.
- Most of the fireworks burst into hearts.

## Credits

The cloud sky is adapted from Aceternity UI's Cloud Shader. The photo string is adapted from the Polaroid Line Carousel. Both are rewritten in plain JavaScript so the site needs no build step.

The last screen ends with "Made with love by Project Arthouse". To remove it, delete the `<p class="credit">` line near the end of `index.html`.
