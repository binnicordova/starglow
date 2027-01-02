# Starglow brand basics (v1.0.1)

Made with the `logo-design` skill flow: brief, 3 concepts, one pick, final SVG, tests.

## The idea

An **S drawn as a constellation** that ends in a bright glint. Five dots joined by a line make the S; the sixth point is the lit star. It says the product in one shape: each finished day lights a star, and the stars become your personal constellation at Day 75.

## Why this concept (and not the others)

| Concept                                                  | Verdict                                                                    |
| -------------------------------------------------------- | -------------------------------------------------------------------------- |
| A. Glint + satellites (big 4-point star with small dots) | Dropped. It is the generic "AI sparkle" look; anyone could own it.         |
| B. Five joined stars in a ring                           | Dropped. It reads as a pentagram. Wrong meaning.                           |
| **C. S-Sky (constellation S + glint)**                   | **Chosen.** Ownable, carries the product idea, and stays legible at 48 px. |

Risk noted: the S is slightly wide; it is kept near-square so it fits the adaptive-icon safe zone.

## Files

- `docs/brand/starglow-mark.svg`: master symbol (transparent, 2 colours).
- `docs/brand/starglow-icon.svg`: full-bleed app icon on night blue.
- `docs/brand/starglow-mark-mono.svg`: one-colour version (used for the Android themed icon).
- App config uses `assets/icon.png` (1024), `assets/android-icon-foreground.png`, `assets/android-icon-background.png`, `assets/android-icon-monochrome.png`, `assets/splash-icon.png`, `assets/favicon.png`.

## Colour

| Token     | Hex       | Use                                                           |
| --------- | --------- | ------------------------------------------------------------- |
| Night     | `#0E1330` | Icon and splash background (same as the app's `colors.night`) |
| Glow      | `#FFC864` | Constellation line and dots                                   |
| Starlight | `#FFF4DC` | The lit glint star                                            |

One-colour: all strokes and dots in one flat colour (black on light, white or Starlight on dark).

## Clear space and size

- Keep clear space equal to the glint's width (about 1/5 of the mark's height) on every side.
- Minimum size: 24 px tall for the symbol alone. Below that, use the flat star from the app UI.
- Adaptive icon: the foreground keeps all artwork inside the central 66% circle (safe zone).

## Do

- Use the mark on Night blue or a very dark surface.
- Keep the glint Starlight and the constellation Glow.

## Don't

- Don't add text, outlines, gradients or shadows to the mark.
- Don't change the S proportions or connect the glint differently.
- Don't place it on light or busy backgrounds in colour; use the one-colour version there.
- Don't combine it with any other brand's name, flower or letter motifs.

## Tests run

- Looked at it at 1024 and 48 px on Night blue: the S and the glint both read.
- SVG audit: 2 colours, no text, no raster, no filters.
- Not done: a professional trademark search. Recommended before any paid marketing.

## Store images

`store/metadata/android/en-US/images/` holds the Play icon (512), feature graphic (1024×500) and 6 phone screenshots (1080×1920). The editor project and real captures are in `store-assets/screenshots/`. Style: Midnight Glow Pro re-hued to Starglow's night and gold, because the app itself is a dark, warm night sky used in the evening. Screens inside the frames are real captures from a Samsung phone (populated demo data restored through the app's own backup file).
