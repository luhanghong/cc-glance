# cc-glance brand identity

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="svg/wordmark/wordmark-dark.svg">
  <img alt="cc-glance" src="svg/wordmark/wordmark-light.svg" height="72">
</picture>

The identity of cc-glance: a name that looks aside, in ink, cream, and one
orange.

## Idea

The two c's of the name are a pair of eyes, and their pupils look to the side: a
glance, which is all the plugin asks of you. An open c is also a ring that is not
yet full, like the ones the plugin draws.

## Elements

| Path | Contents |
| --- | --- |
| `svg/wordmark/` | The name, with the eyes as its first two letters |
| `svg/mark/` | The pair of eyes alone |
| `svg/glyph/` | One eye, for square and very small places |
| `svg/icon/` | One eye on a tile, `light` and `dark` |
| `svg/social/` | 1280 x 640 link preview |
| `png/social/` | The link preview as a raster |

`light` is for light backgrounds and `dark` for dark ones; `black` and `white`
are single color, for one-color print, engraving, and stamps.

## Usage

- **Wordmark first**: it already holds the mark, so never set the two side by
  side. Use the pair where the name stands nearby as text, and one eye in a
  square.
- **Clear space**: keep the width of one c free on every side.
- **Minimum size**: wordmark 20 px tall; pair 16 px tall; one eye 16 px.
- **Color**: orange is for the pupils only.
- **Do not** mirror or rotate the eyes, move the pupils, close the c's, add
  eyelids or lashes, or set the name in another typeface.

## Color

| Token | Value | Use |
| --- | --- | --- |
| ink | `#211d1b` | Letters on light backgrounds, dark tiles |
| cream | `#f6efe6` | Letters on dark backgrounds, light tiles |
| orange | `#d97757` | Pupils |

The orange is that of Claude Code's own context ring. It has 3:1 contrast against
`#ffffff`, `#0d1117`, and ink, and a little less (2.7:1) against cream, where the
ink around it carries the shape. It is not for text.

## Typography

The name is set in Outfit SemiBold, whose round letters match the eyes, and the
tagline of the link preview in Outfit Regular. The typeface is by the Outfit
Project Authors, under the SIL Open Font License 1.1. All text is outlined, so no
font is needed to show the artwork.

## Construction

One eye sits on a 72 x 72 grid: a ring of radius 28 about the center, drawn 13
wide, open 84 degrees to the right, with round ends. The pupil has a radius of 10
and sits 7 to the right of the center. In the pair the centers are 78 apart. The
eyes in the wordmark are heavier, to match the letters.

## Applying the identity

- **README header**: `svg/wordmark/wordmark-light.svg` and `-dark.svg`.
- **Plugin icon**: `.claude-plugin/icon.png`, 512 px, is a raster of
  `svg/icon/app-icon-dark.svg`. Change both together.
- **GitHub social preview**: upload `png/social/social-preview-dark.png` under
  Settings, General, Social preview; GitHub does not read it from the repository.
