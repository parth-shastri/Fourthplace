# Visual assets

The interface uses Helvetica Neue, with Helvetica, Arial, and sans-serif as fallbacks. The Instagram headline sample most closely matches Helvetica Neue Bold.

The comparison uses the full-resolution Arrabbiata post at `https://www.instagram.com/p/DfR7OttOQa0/`. A local glyph comparison scores Helvetica Neue Bold above the other installed fonts. The post does not expose its original font metadata.

The site uses installed fonts. It does not distribute licensed Apple font files. Devices without Helvetica Neue use the fallback fonts.

Spooky Whisper supplies fixed handwritten phrases on every public page and on both sign-in pages. The font comes from the [Creative Fabrica freebie](https://www.creativefabrica.com/product/spooky-whisper-3/), downloaded on December 23, 2026.

The [Single Sales License](https://www.creativefabrica.com/single-sales-license/) permits font designs but excludes webfont embedding. The site serves complete phrases as SVG artwork. Accessible text accompanies each phrase. The original font stays outside the repository and public assets.

The downloaded file identifies itself as Spooky Whisper Demo, Regular. The package comes from the commercial freebie download, rather than a personal-use download site.

To rebuild the accents, use the licensed font on your computer:

```sh
uv run --with fonttools python scripts/build-accent-lettering.py /path/to/font.ttf
```

The script writes one SVG for each phrase and records each size in `frontend/src/lib/lettering.json`. The `Lettering` component uses the SVG as a mask, so the phrase takes the current text color. Some phrases have a stacked version for narrow screens.

## Layered pages

Each public page uses full-width sections with a paint wash, a large Helvetica heading, and a handwritten phrase. Photographs overlap the headings. Glass panels hold short text, forms, and controls.

`frontend/src/components/paint.css` holds the shared rules. `frontend/src/components/Paint.jsx` holds the `Wash`, `Lettering`, `CutOut`, and `ActionLink` components. The content of each section is 100 units wide, and `--u` is one unit. The content fills small screens and takes four fifths of a laptop screen. Use `--u` for the sizes of headings and photographs, so that the overlaps stay the same on each screen. Use `--bleed` to move a photograph to the edge of the window.

The cut-out photographs come only from the warm photographs that the website already uses. The microphone on the Events page comes from the Open Mic poster. To rebuild them on a Mac:

1. Run `scripts/cut-out-photos.swift` to separate each object from its background.
2. Run `scripts/cut-out-easels.py` to cut out the canvases with their wooden stands. Give it the directory of cut-outs.
3. Run `scripts/build-layered-assets.py` to write the washes and the WebP variants.

The homepage, the Events page, and Our story show the canvases from the art table photograph on their wooden stands. The tree canvas hides one end of the abstract stand in the photograph, so the script rebuilds that end from the same stand. All these canvases drift slowly. All cut-outs grow and tilt under the pointer. Both effects stop when the visitor asks for reduced motion.

The comments at the start of each script show the full commands. The second script records the photograph sizes in `frontend/src/lib/cutouts.json`.

Links to Instagram use the Instagram logo. Other links use an arrow or an icon for the action.

The website studio and the staff workspace use the same colors with plain, solid surfaces. Their rules are in `frontend/src/components/studio.css`.

## Photographs and logos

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

The wheel uses SVG sectors, a brass rim, and the FP center mark. Its animation stops on the result from the server. Reduced motion skips the rotation.

The menu shows a cut-out photograph on a honey wash beside each section, and square dietary marks. Desserts and Add-ons have no photograph. `menuPhotos` in `frontend/src/lib/photos.js` selects the cut-out for each section. Existing Radix controls supply search filters and the printed menu dialog.

The footer includes a 2172-pixel image variant. Its responsive sizes account for the full image width behind the mobile crop.

The food and drink images use café posts as references. The Events page now promotes interesting events every weekend.

The Events page shows the canvases on their stands with the microphone from the Open Mic poster. The story timeline shows the poster without a schedule, and directs visitors to Instagram for the next Open Mic.

`docs/post-sources.json` records the source links and dimensions. Edited food and drink images remove text overlays. CSS controls the visible crop and photo overflow.

The earlier Coconut Cloud photograph comes from the user-selected third carousel slide. The uploaded artboards now supply the active drink and food highlights.

The home favorites contain one beverage, one food item, and one art item. Velvet Guava remains in the menu.

Velvet Guava now uses the uploaded photograph of a single glass. The burger photographs retain the original Fourth Place flags.

The gallery uses a stable collage with different photo sizes and rotations. Each photo still opens in the existing viewer.

The story timeline draws its progress line as the visitor scrolls. Text moves into place beside each photo reveal. Reduced motion shows complete photos and a full progress line.

The header is a glass bar above the page. Narrow screens use the existing Radix sheet for navigation.

Glass surfaces use irregular dry-brush marks and small paint drops over blurred backgrounds. A faint monochrome blend keeps the paint in each surface’s color tone.

Reduced transparency hides the brush marks and uses opaque surfaces.

The wheel has a raised rim, a recessed face, and a raised center mark.

Handwritten accents use varied, gentle angles. The angles stay fixed between visits and become slightly smaller on narrow screens.

Run the build from the repository root:

```sh
FP_UPSCALER_BIN=/path/to/realesrgan-ncnn-vulkan \
FP_UPSCALER_MODELS=/path/to/models \
node scripts/build-image-assets.mjs
```

The command requires ImageMagick and the official Real-ESRGAN portable package. It does not use Runway.
