# The look of the H5P files

Every .h5p file the packager writes (`tools/package-h5p.mjs`) shares one look, set by a **template**: a small JSON file in `templates/h5p/`. The default, `templates/h5p/se-quest-academy.json`, is the app's own look: the colors, font and corners of `app/style.css` and the academy's name. A different template can be used in its place when building, and can be tried in the package preview.

## What a file can carry, and what needs a Moodle setting

The files hold content only: the platform draws them with its own H5P libraries and their CSS, and a .h5p file cannot bring a style sheet. What a file can carry is what H5P's own content check keeps in the text of an `H5P.AdvancedText` (`validateText` in H5P's PHP library, which Moodle uses; checked in `h5p.classes.php` on the H5P project's GitHub, 2027-01-01):

| Part | In the file | Needs the platform CSS |
|---|---|---|
| Brand name and tagline at the top of every file, the footer, the title prefix on each course | yes | |
| Colors of headings, callout labels, the banner words | yes (inline `color`, 6-digit hex only) | |
| Class hooks (`seqa-brand`, `seqa-h`, `seqa-callout seqa-good`, `seqa-footer`...) | yes (H5P keeps `class`) | |
| Buttons, answer boxes, right and wrong colors, score bar, corners | | yes |
| The font | | yes (H5P drops `font-family` from AdvancedText) |
| The banner bar, callout boxes, spacing | | yes (H5P drops padding and borders) |

So a file looks branded anywhere (its words and colored text), and fully branded once the platform has the CSS.

**Moodle.** An admin pastes the CSS once for the whole site: Site administration > H5P > H5P settings > **Custom CSS**. Moodle's docs say this setting is in Moodle 4.3.3 and later. Moodle adds it to the H5P content it shows. The packager writes that CSS as `look/h5p-custom.css` in the academy ZIP, and `--css file.css` writes it anywhere. The preview's **Download the CSS for Moodle** gives the same file for whichever look is picked.

Not tried yet in the target Moodle: check that its version has the setting, and whether its admins allow it. On a Moodle with an older H5P core than the libraries read (the theme variables below), the buttons keep H5P's own colors; the file's words and colored text still show.

**Other platforms.** The CSS works with any H5P player that lets you add CSS after its styles: WordPress and Drupal (their H5P modules have a hook that adds styles) and h5p-standalone (its `customCss` option). H5P.com sets its look in its own organisation settings instead.

## How the CSS works

H5P's player and its newer libraries (the ones the preview plays: H5P.Question 1.5, H5P.MultiChoice 1.16, H5P.JoubelUI 1.3) draw buttons, answers and feedback from CSS variables named `--h5p-theme-*`, set in the player's `h5p.css`. The look's CSS sets those variables from the template's colors, font and corners, then styles the `seqa-*` hooks in the files (the banner bar, callout boxes, the footer, a two-tone focus ring). The hooks use `!important` on color, so a site's CSS from a newer template wins over the colors written into older files. The CSS loads nothing from anywhere else: no fonts, pictures or `@import`.

## A template

```json
{
  "format": "seqa-h5p-look/1",
  "name": "SE Quest Academy",
  "colors": {
    "accent": "#0c3b6e", "accentInk": "#ffffff", "ink": "#1b2430", "muted": "#566274",
    "background": "#f6f7f9", "surface": "#ffffff", "line": "#cfd6df",
    "good": "#146c2e", "bad": "#9b1c1c", "warn": "#8a5a00", "focus": "#f5a000"
  },
  "font": "system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif",
  "radius": "0.4rem",
  "titlePrefix": "SE Quest Academy: ",
  "banner": { "show": true, "title": "SE Quest Academy", "tagline": "Quest-based systems engineering training" },
  "footer": "",
  "labels": { "good": "Good", "bad": "Not good", "note": "Note", "warn": "Watch out" },
  "css": ""
}
```

| Field | What it sets | Where it shows |
|---|---|---|
| `format` | `seqa-h5p-look/1` (optional in a template of your own) | |
| `name` | the look's name | the CSS's header, the preview |
| `colors.accent` | buttons, headings, the banner bar, links | file and CSS |
| `colors.accentInk` | text on the accent (button labels, the banner) | CSS |
| `colors.ink`, `muted` | body text, second-level text | CSS (muted also in the file: tagline, footer) |
| `colors.background`, `surface`, `line` | behind the content, cards and answer boxes, borders | CSS |
| `colors.good`, `bad`, `warn` | right and wrong answers, callouts | file (callout labels) and CSS |
| `colors.focus` | the keyboard focus ring, drawn with an ink-colored inner ring | CSS |
| `font` | a CSS font list; the fonts must already be on the learner's device | CSS |
| `radius` | corners, such as `0.4rem`, `6px` or `0` | CSS |
| `titlePrefix` | before each course's title (lesson files keep their own title) | file |
| `banner` | `show`, `title` (the name by default), `tagline` | file (the bar is CSS) |
| `footer` | a line at the end of every file; empty for none | file |
| `labels` | the words before callouts | file |
| `css` | extra CSS, as text or a list of lines, added at the end | CSS |

Colors must be 6-digit hex (`#0c3b6e`): H5P drops other forms from the text. Keys that start with `_` are notes for people and are skipped.

**A template of your own lists only what it changes.** The rest comes from the default. `templates/h5p/example-harbor-green.json` is an example with a made-up name: a new accent, a serif font, square corners, its own banner, footer and one extra CSS rule.

**Checks.** The packager and the preview refuse a template with an unknown field or color, a color that is not 6-digit hex, a font or corner value that is not a plain CSS value, or CSS with `@import`, `url(...)` or `</`. They warn, and still use it, when a pair of colors is under WCAG 2.1 AA contrast (4.5:1 for text, 3:1 for the two colors of the focus ring).

## Use a template

- Build: `node tools/package-h5p.mjs --template my-look.json` (the whole academy, with `look/` in the ZIP), or `node tools/package-h5p.mjs --track <course> --template my-look.json --css my-look.css`.
- Preview: **Look and feel** on the preview page. Pick the default or an example, or load a template from the device. The H5P pages then add that look's CSS; **With the platform CSS** switches it off, to see a file as a platform without the CSS shows it. The banner words, footer, title and the colors written into the text are set when a file is built, so build with the template and open the file under **Your own file** to see all of it.

## Tests

`tests/h5p-look.test.mjs`: the default is the app's colors and passes every check, every template in `templates/h5p` is accepted, merging, refusals, contrast warnings, the CSS and its theme variables, the branded parts in the files, and the command's `--template`, `--css` and `look/` folder. `tests/h5p.test.mjs` checks every attribute in every file against H5P's content check (class, and only the styles it keeps, on the tags it keeps them on). `tests/preview-browser.mjs` checks the look in a real browser: the theme variables and banner bar on the content, the switch, picking and loading a template, a refused one, and the CSS download.
