# Visual assets

The interface uses Helvetica Neue, with Helvetica, Arial, and sans-serif as fallbacks. The Instagram headline sample most closely matches Helvetica Neue Bold.

The comparison uses the full-resolution Arrabbiata post at `https://www.instagram.com/p/DfR7OttOQa0/`. A local glyph comparison scores Helvetica Neue Bold above the other installed fonts. The post does not expose its original font metadata.

The site uses installed fonts. It does not distribute licensed Apple font files. Devices without Helvetica Neue use the fallback fonts.

Spooky Whisper supplies fixed handwritten accents on the home, story, menu, and sketchbook sections. The font comes from the [Creative Fabrica freebie](https://www.creativefabrica.com/product/spooky-whisper-3/), downloaded on December 23, 2026.

The [Single Sales License](https://www.creativefabrica.com/single-sales-license/) permits font designs but excludes webfont embedding. The site serves complete phrases as SVG artwork. Accessible text accompanies each phrase. The original font stays outside the repository and public assets.

The downloaded file identifies itself as Spooky Whisper Demo, Regular. The package comes from the commercial freebie download, rather than a personal-use download site.

To rebuild the accents, use the licensed font on your computer:

```sh
uv run --with fonttools python scripts/build-accent-lettering.py /path/to/font.ttf
```

The SVG logos trace the original logo outlines. They preserve the FP mark and original lettering. The favicon uses the SVG FP mark.

The footer uses generated paint and wash artwork. Its source PNG stays in `frontend/public/assets/footer-courtyard-wash.png`. The links appear above the artwork at the upper left. The logo appears at the lower right.

The footer keeps its original watercolor style and pale colors. Its tables, black lattice chairs, plants, roof beams, and rope-hung bulbs follow `Artboard 12.png`.

The eleven uploaded artboards supply real café photographs for the menu, home favorites, story, and gallery. `docs/editorial-sources.json` records their source filenames.

Warm photo treatments match the older courtyard, art, and workshop photographs to the uploaded set. The original photographs remain available. The food highlights use the supplied photographs.

`photo-treatments.js` maps earlier photograph paths to the active images. This mapping also covers gallery photographs from the server.

Build the uploaded photographs and optional treatments with this command:

```sh
node scripts/build-editorial-assets.mjs /path/to/artboards /path/to/grades.json /path/to/footer.png
```

Each grade entry contains a `name` and a source `path`. The script writes WebP variants and updates the image manifest.

The sandwich photograph uses an edited version with a clean tabletop, a closer crop, and stronger light on the food. The original photograph remains available.

The image build uses the official Real-ESRGAN x4plus model for small photographs. It uses Lanczos for printed pages and large images. Larger dimensions do not restore lost original detail.

The build saves WebP images and responsive variants in `frontend/public/assets/enhanced`. The manifest records source dimensions, output dimensions, and processing methods. Original images remain available.

The post background supplies the main green, `#15362e`. Its lettering supplies the warm yellow, `#f9d290`. The shared theme and menu use these colors.

Thin SVG leaf outlines follow the post treatment around photographs and green sections. The leaf artwork uses local assets without external image requests.

The wheel uses SVG sectors, a brass rim, and the FP center mark. Its animation stops on the result from the server. Reduced motion skips the rotation.

The menu uses photographs beside each section and square dietary marks. Existing Radix controls supply search filters and the printed menu dialog.

The footer includes a 2172-pixel image variant. Its responsive sizes account for the full image width behind the mobile crop.

The food and drink images use café posts as references. The Events page now promotes interesting events every weekend.

The Events page uses an art photograph instead of the earlier Saturday poster. The story timeline directs visitors to Instagram for the next Open Mic.

`docs/post-sources.json` records the source links and dimensions. Edited food and drink images remove text overlays. CSS controls the visible crop and photo overflow.

The earlier Coconut Cloud photograph comes from the user-selected third carousel slide. The uploaded artboards now supply the active drink and food highlights.

The home favorites contain one beverage, one food item, and one art item. Velvet Guava remains in the menu.

Velvet Guava now uses the uploaded photograph of a single glass. The burger photographs retain the original Fourth Place flags.

The gallery uses a stable collage with different photo sizes and rotations. Each photo still opens in the existing viewer.

The approved Gallery mock supplies compact button corners, separate icon spaces, and soft shadows. The website keeps its page layout and section order.

Gallery headings pair bold Helvetica Neue with smaller Spooky Whisper artwork. White photo frames use gentle rotations and keep captions outside the images.

The story timeline draws its progress line as the visitor scrolls. Text moves into place beside each photo reveal. Reduced motion shows complete photos and a full progress line.

The navigation uses the existing Radix sheet. Its membership button uses a translucent fill without a gradient or border.

Glass surfaces use irregular dry-brush marks and small paint drops over blurred backgrounds. A faint monochrome blend keeps the paint in each surface’s color tone.

Light page backgrounds and photo frames use a fine canvas weave. The texture stays beneath the content and does not cover photographs.

Reduced transparency hides the decorative textures and uses opaque surfaces. Membership buttons include a right arrow. Text links align with adjacent paragraphs.

New fixed Spooky Whisper phrases appear in the favorites and gallery headings. The wheel adds a raised rim, recessed face, and raised center mark.

Handwritten accents use varied, gentle angles. The angles stay fixed between visits and become slightly smaller on narrow screens.

Run the build from the repository root:

```sh
FP_UPSCALER_BIN=/path/to/realesrgan-ncnn-vulkan \
FP_UPSCALER_MODELS=/path/to/models \
node scripts/build-image-assets.mjs
```

The command requires ImageMagick and the official Real-ESRGAN portable package. It does not use Runway.
