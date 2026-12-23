# Website analysis and changes

## Existing problems

The logo used geometric letters, but the website used italic Fraunces headings and Sora body text. The interface also used grain, cursor decoration, a fixed introduction, and repeated decorative labels.

Some original menu records used photographs of other items. Their descriptions and categories did not match the supplied menu. The API proxy also removed a prefix that the menu endpoint required.

The sketchbook lacked undo, redo, persistent storage, and download controls. Its toolbar and drawing behavior used custom code.

The website studio used small labels and inconsistent chart colors. Its menu editor required a photograph for every item. The NFC application had a separate backend and a custom JavaScript interface.

## Component and design decisions

Helvetica Neue supplies the main text. Spooky Whisper supplies fixed accent graphics. The theme preserves forest green and gold. Translucent navigation uses a strong surface behind the links.

shadcn/ui supplies controls, dialogs, sheets, tabs, tables, tooltips, and notifications. Radix handles their interaction behavior. Recharts supplies analytics plots. React Sketch Canvas supplies drawing behavior. Simple Icons supplies social logos.

Application code composes these components and connects them to the APIs. The interface does not replace library keyboard or focus behavior with custom controls.

The build loads public pages, the sketchbook, and administration screens in separate bundles. The font stack uses Helvetica Neue, Helvetica, Arial, and sans-serif.

The public website uses the original forest, moss, and sage greens. The navigation includes Spin and Guestbook. The spin page shows its wheel before sign-in. The registration page returns guests to the wheel when they arrive from that page.

The preview includes copies of the original public gallery and menu photos. `photo-sources.json` records their public URLs. API gallery records replace the default gallery. Uploaded menu photos take priority over bundled photos. The menu import preserves existing uploaded photos.

## Menu source and import

The ten supplied menu pages define names, prices, descriptions, variants, bestseller marks, and dietary labels. The catalogue contains 67 entries.

Descriptions use the listed ingredients. Unspecified art materials remain unspecified. The Special Kit has no supplied price, so it displays **Ask at the counter**.

The import records a release marker. It hides previous items without deleting their records. Later startups leave administrator edits unchanged. The menu editor supports optional photographs and size or flavor options.

## Administration and data boundaries

The loyalty service reuses the implementation from the sibling NFC repository. It retains its separate database, staff sessions, purchase rules, receipt uniqueness, and transaction ledger.

New administration endpoints add period reports and staff management. Reports use ledger transactions and the configured business timezone. Empty periods show empty states.

Counter staff can enroll members, replace cards, record qualifying purchases, and confirm redemptions. Administrators also manage rewards, earning rules, reports, and staff accounts. Access changes revoke the affected staff sessions.

Website membership and loyalty membership remain separate. The release does not infer an account mapping or convert stamps into points.

## Content boundaries

Sourabh’s founder section is editorial copy based on the requested art, food, and music direction. It does not claim a founding date or quote him.

The social links use the existing Instagram account and business phone number. The favicon uses the supplied FP mark.

The sketchbook stores data on the current device. It does not publish guest drawings or transfer them to the server.

## Checks on December 22, 2026

All 57 backend tests pass. The tests include existing database updates, menu history, concurrent administrator changes, and loyalty transaction rules.

The production frontend builds successfully. The dependency audit reports no known frontend vulnerabilities. Ruff reports no findings in the new loyalty service and tests.

Browser checks cover desktop and 390-pixel mobile layouts. They include menu search, printed pages, menu edits, staff navigation, purchases, and redemptions.

The restored spin flow returns a signed-in guest to the wheel. The preview spin matches its result and saves the coupon in the wallet. The sign-out control clears the website session.

The browser checks use card IDs. A physical NFC reader still needs a hardware check.

The sketchbook retains a drawing after reload. Undo, redo, and PNG export work in the browser.

The preview uses isolated SQLite files and sample members. It does not modify the existing website database or the sibling NFC repository.

The source check finds no em dashes or decorative dot separators. The documentation checker scores range from 0.00 to 0.36 findings per 100 words.

## Checks on December 23, 2026

The updated menu preserves all 67 entries, prices, descriptions, and printed pages. Browser checks cover category selection, dietary filters, and desktop and mobile layouts.

The SVG wheel replaces the canvas wheel. Three geometry tests pass for prize positions, invalid prizes, and closed sectors.

The local preview spin stops on the server result. Its button prevents duplicate spins. Account changes clear the displayed result and wheel state.

The production frontend build passes after the palette, menu, and wheel changes. The preview uses the existing isolated databases.

The Events page separates a past open mic from current announcements on Instagram. Its local data module records the source and Satara time offset.

The November 25 post has conflicting dates. Its poster says November 28, but its caption says December 28. The page excludes that date.

The mobile navigation closes after selection. Its Sketchbook link moves focus and scroll position to the sketchbook. The membership button has no gradient or border.

The story page uses a vertical timeline. Art kits and the Chicken High Protein Panini appear without unconfirmed dates. The open mic uses its December 19 date.

The hero has no horizontal divider. Public buttons use rounded corners, larger action buttons, and visible focus states.
