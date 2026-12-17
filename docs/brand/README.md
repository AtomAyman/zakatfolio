# Zakatfolio brand guide

**Version 2.0 · December 2026.** This folder is the source of truth for how Zakatfolio looks, sounds and behaves. The visual version is [`brand-guide.html`](./brand-guide.html); open it in a browser. Colour and type tokens are in [`tokens.css`](./tokens.css), logo files in [`logo/`](./logo), and the reference screens in [`mockups/`](./mockups).

> Scope: this folder defines the brand only. It doesn't change any app page or component. A redesign session reads these files and applies them.

**v2.1 (December 2026).** The display face changes from Instrument Serif to Noto Serif, used Light at two widths, and the wordmark is redrawn in it. The Z icon is unchanged.

**What changed from v1.** The name, voice, logo and colours stay. The look moves from "cards with labels" to "a well-set ledger": fewer boxes, hairlines and dotted leaders instead of nested cards, one large serif figure per screen, buttons in three clear weights, pills only for states that change, and gold kept for Zakat alone. The reference for every rule below is the set of screens in `mockups/`.

---

## 1. Name and idea

| | |
|---|---|
| **Name** | **Zakatfolio**, one word, capital Z only. Never "ZakatFolio", "Zakat Folio" or "ZAKATFOLIO". |
| **Say it** | zuh-KAAT-foh-lee-oh |
| **Tagline** | **Zakat, made clear.** |
| **Promise** | **Counted with care. Given with heart.** |
| **Positioning line** | Calculate, track and pay your Zakat with confidence. |
| **App Store title** | Zakatfolio: Zakat Calculator (subtitle: Track, pay and remember Zakat) |

A *folio* is a page of a ledger, where an honest account is written down. Zakatfolio is that page for your Zakat. It weighs your wealth carefully, shows the working for your madhab, and keeps every year's record in a spreadsheet the user owns. **The ledger is also the visual idea:** the interface should feel typeset, like a well-kept account book, not assembled from boxes.

Three pillars:

- **Clarity:** plain-language answers to "does this count, and why?" for each line, across the four Sunni madhabs.
- **Custody:** the user's data lives in their own Google Sheet (Excel next). We don't store their finances, and we don't link to banks.
- **Continuity:** the Zakat date on the Hijri calendar, a reminder before it arrives, and a folio for every year.

Earlier working names are retired. Use Zakatfolio everywhere; never mention the old names in public copy (another Zakat calculator uses one of them).

### Messaging

The tagline is always paired with the promise line. Read together, they form one sentence about the Zakat itself: it is *made clear*, *counted with care* and *given with heart*. That is the arc of the product (understand, calculate, pay), and it ends on the person's own act of giving.

> **Zakat, made clear.**
> Counted with care. Given with heart.

| Level | Line | Where it's used |
|---|---|---|
| **Tagline** | Zakat, made clear. | Logo lockups, landing hero, social image, email footer |
| **Promise** | Counted with care. Given with heart. | Directly under the tagline, wherever there's room |
| **Short promise** | Given with heart. | Bios, footers and anywhere the full promise won't fit |
| **Positioning** | Calculate, track and pay your Zakat with confidence. | Store descriptions, press |
| **Hero line** | Know what you owe and why, line by line, for your madhab. | Landing hero subheading |
| **Privacy line** | Never sold. Never shared. | Privacy page and data-handling copy only. Use it only while it's literally true in the terms of service. |
| **Descriptor** | Zakat calculator and tracker | Page titles, search snippets |
| **Proof points** | All four madhabs · Hijri Zakat date · No bank linking | One quiet line under the hero actions, store screenshots |
| **Campaign line** | Careful numbers. Peaceful heart. | Ramadan posts, the end of onboarding, email subject lines. Never in place of the promise. |
| **Seasonal lines** | Ready before Ramadan. · Never miss your Zakat date. · Last year's folio, ready to update. | Ramadan campaigns, reminder emails |

**Rules**

- Lead with the tagline; never stack more than two lines of slogan.
- Write "Zakat, made clear." with the comma and the full stop. *clear* in the serif italic, in brass ink, is the **only** italic in the whole brand. No other headline gets an italic accent word.
- Write the promise exactly as "Counted with care. Given with heart.": two sentences, each with a full stop. Don't change "given" to "paid", and don't add "your".
- The promise makes no claim about where data is stored, so it stays true as storage changes (Google Sheets, Excel, or Zakatfolio's own database).
- Privacy claims belong on the privacy page and must be literally true for every user. "Your numbers stay in your own spreadsheet." was the promise until December 2026. It's retired because Zakatfolio is adding its own database; don't use it in new copy, and replace it in existing site copy when the landing page is next updated.
- **Alternatives to A/B test on the landing page later:** "Know what you owe, and why." and "Every year, accounted for." Keep the promise line underneath either way.

---

## 2. Voice and tone

Calm, exact and warm: a knowledgeable friend who shows the working. We explain once, clearly, and never rush or pressure. With religious matters we cite sources, say where scholars differ, and never overclaim.

| Principle | Do | Don't |
|---|---|---|
| Explain the why | "Your gold is above nisab, so it counts this year. Here's how we got there." | "Unlock your Zakat potential!" |
| Be honest about privacy | "We write to your Google Sheet. We never see your balances." | "Bank-grade military encryption keeps you 100% safe." |
| Name differences of opinion | "The Hanafi school counts jewellery you wear; the other three exempt it. We've used your choice: Hanafi." | "This is obligatory for everyone." |
| Remind, don't nag | "Your Zakat date is in 14 days. Your numbers are ready to review." | "Don't miss your deadline! Act now!" |
| Gloss terms once | "Nisab (the minimum wealth before Zakat is due) is $10,880 today." | "Your NW exceeds the nisab threshold per the hawl." |
| Plain, short controls | "Record a payment", "Add gold", "Review figures" | "Submit", "Proceed", "Sync data payload" |

**Copy rules**

- Sentence case everywhere, including labels and table headers. No ALL-CAPS labels.
- Buttons, labels and captions have no full stop; paragraphs do.
- No exclamation marks in the interface.
- **Religious statements come from the calculation rules, never from copywriting.** Any line that says what a school counts, exempts or deducts must match `src/lib/zakat-engine.ts` (for example: debts are a year of payments in the Hanafi school and only what's due now in the other three). Don't write reassurances about rulings, such as "it's fine to pay late".
- Every sample figure is labelled "Sample figures" once per block, in a footnote, not as a pill.

**Words we use:** Zakat (not Zakah or Zakaat in UI copy) · nisab · your Zakat date · madhab · "your sheet" · "record a payment" · "not zakatable" (not "exempt" or "deductions") · "taken off" for debts · "Folio 1448" for the year. Write Arabic terms in plain Latin letters in the UI. Use Arabic script (زكاة) only as a marketing accent. Never use Quranic verses as decoration; when we cite one, cite it in full with its reference. No crescents, mosque silhouettes or Allah's name in brand graphics.

---

## 3. Logo: the Z tile

The mark is a square tile of lagoon teal, cut into pieces by fine dark grout like a panel of zellige.

1. **The tile:** eight grout lines radiate from the letter to every corner and to the middle of each edge. Alternate ground pieces are glazed a deeper teal.
2. **The Z:** inlaid in brass at the centre, a geometric, point-symmetric Z drawn on the same 45° lines as the pattern.
3. **The portion:** the first piece of the Z is a separate, brighter gold inlay: the share of wealth set aside first, as Zakat. This piece is also the brand's one signature detail in the interface (see section 6).

**Mark colours are fixed and never follow the theme:** tile `#0E6A66` · deep pieces `#0A5652` · Z `#D8B166` · portion `#F0D594` · grout `#052826`. The grout is solid, so the mark looks the same on light, dark and photographic backgrounds.

### Files (`logo/` and `png/`)

| File | Use |
|---|---|
| `zakatfolio-mark.svg` | The full-colour mark, any background |
| `zakatfolio-mark-mono.svg` / `-white.svg` | One-colour versions for embossing, stamps and single-colour print |
| `zakatfolio-lockup.svg` / `-reverse.svg` | Mark + wordmark for light / dark backgrounds |
| `zakatfolio-lockup-mono.svg` / `-white.svg` | One-colour lockups |
| `zakatfolio-wordmark.svg` (+ `-reverse`, `-white`) | The wordmark alone, Noto Serif Condensed Regular at −0.5% tracking, kerned and outlined |
| `zakatfolio-app-icon.svg` / `-rounded.svg` | Store icon (full square) / web and PWA icon (corners rounded) |
| `favicon.svg` | The tile with slightly heavier grout |
| `png/…` | App icons (1024, 512, 192, 180), favicon.ico, the social image and 2400px logo PNGs |

The newsroom page (`/newsroom`) offers every logo as SVG and PNG from `public/brand/`.

### Rules

- **Clear space:** a quarter of the mark's height on every side. **Minimum sizes:** lockup 96px wide, mark 16px.
- **Lockup:** wordmark cap height about 74% of the mark's height, gap 24% of the mark height.
- **Don't** recolour, stretch, rotate or redraw the mark, move the portion piece or remove the grout.
- **One exception, the glazed tile:** on the landing hero and in store or social artwork, the mark may be shown as a ceramic object: the same artwork with a soft diagonal glaze highlight, a thin light rim and a soft shadow below it (see `brand-guide.html`). Never in the app chrome, never with a coloured glow, never animated.

---

## 4. Five principles

These decide every case the rest of the guide doesn't cover.

1. **Typeset, don't box.** Group with space, hairlines and dotted leaders first. Use a card only for a separate thing you can look at or act on. Never put a card inside a card.
2. **One loud thing per screen.** Each screen has one large serif figure or title and one main button. Everything else is quieter.
3. **Gold means Zakat.** The portion gold and brass ink mark the Zakat share and nothing else: not progress, not warnings, not decoration.
4. **State, not decoration.** Pills, colour changes and counts appear only when something has a state the user should notice, and they change when the state changes.
5. **Visible, in order.** People open Zakatfolio a few times a year. Important actions stay visible as buttons, in three weights, next to what they act on. Search helps; it never replaces a visible way in.

---

## 5. Colour

One calm primary (lagoon teal), cool mist neutrals, ink for the main button, and gold kept for Zakat. Values are in `tokens.css`; the table shows light / dark.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--background` | `#F4F7F7` | `#0B1718` | Page (mist) |
| `--card` | `#FFFFFF` | `#122224` | Cards, panels, inputs |
| `--foreground` | `#10292B` | `#E4EFEE` | Main text (ink) |
| `--muted-foreground` | `#4A6466` | `#93ACAC` | Secondary text, meta lines |
| `--border` | `#D5E1E1` | `#24393B` | Hairlines, card outlines |
| `--border-strong` | `rgb(16 41 43 / .5)` | `rgb(228 239 238 / .45)` | Ledger total rules, dotted leaders, quiet-button outline |
| `--action` / `--action-foreground` | `#10292B` / `#F4F7F7` | `#E4EFEE` / `#0B1718` | **The main button** (ink in light, paper in dark) |
| `--primary` | `#0E6A66` | `#4CC0B4` | Teal: selection, focus, progress, links, the countdown |
| `--portion` | `#F0D594` | `#F0D594` | The Zakat mark (the logo's gold piece) |
| `--brass-ink` | `#7D5A1E` | `#D8B166` | Zakat figures as text |
| `--brass` | `#A87B2F` | `#D8B166` | Link underlines, footnote marks |
| `--success` | `#1F7A4D` | `#6FD19A` | Paid, above nisab, saved |
| `--warning` | `#8A5A00` | `#E8B65A` | Due within 30 days, needs a figure |
| `--destructive` | `#B42318` | `#F08A7C` | Overdue, errors, delete |
| `--input` | `#738C8D` | `#577173` | Form field borders |

**How colour is used**

- **Teal is for doing:** the focus ring, a selected choice, the paid bar, the step dashes, the countdown while it's calm, the active toggle. It is not the main button.
- **Ink is the main button** in light mode; paper-white in dark mode. One per screen.
- **Gold is for Zakat only:** the portion block, the Zakat threads in the flow chart, the Zakat total in brass ink, the "Value today" box in forms. The paid bar is teal, not gold.
- **Status colours are for states,** always with a word: success, warning and destructive never decorate.
- All text pairs meet WCAG AA (4.5:1). Input borders, brass and the portion mark meet 3:1 for non-text UI.

---

## 6. Typography

| Role | Family | Use |
|---|---|---|
| Display | **Noto Serif** Light 300, one variable font at two widths: **Condensed** (75%) by default, **ExtraCondensed** (62.5%, the `display-tight` class) for the landing headline and the one big figure. Italic only for *clear.* | Page titles ("Folio 1448", "What you own"), card titles, the one big figure per screen, the landing headline |
| Interface | **Hanken Grotesk** 400 / 500 / 600 | Everything else: body, labels, buttons, table figures, totals |

| Style | Size / line height | Family |
|---|---|---|
| Hero headline | 84 / 82, −1.5% | serif, ExtraCondensed |
| Big figure | 88 / 80 (56 on phones, 52 when the figure is long) | serif ExtraCondensed, tabular |
| Page title | 48 / 48 | serif, Condensed |
| Card title | 24–28 / 1.1 | serif, Condensed |
| Total | 22 / 1.2, 500–600 | sans, tabular |
| Body | 15–16 / 24 | sans 400 |
| Meta, captions | 13–14 / 20 | sans 400, `--muted-foreground` |
| Label | 14 / 20, 600 | sans, sentence case |

**Rules**

- **One big serif figure per screen.** Other Zakat totals on the same screen use the sans at 500–600 in brass ink.
- Never use the serif for buttons, labels, table cells or anything under 22px.
- The two widths come from one file: narrow where the type is biggest, a little wider where it is smaller so it stays easy to read. Don't use the normal (100%) width.
- The wordmark is Noto Serif Condensed **Regular** (400), not Light, so it holds up at small sizes. Use the SVG files or `<Logo variant="lockup">`; never retype it.
- If Arabic text is ever needed, pair with Noto Naskh Arabic.
- Numbers that line up use `font-variant-numeric: tabular-nums`. Show whole units for big amounts ($11,250); show cents only where the user typed them or a sum needs them.
- No uppercase labels, no letter-spaced labels, no italic emphasis (except *clear.*).
- **The signature:** a 9px square in `--portion` with a hairline brass edge sits before "Zakat due" and "Zakat at 2.5%". Use it nowhere else.

---

## 7. Surfaces, spacing and shape

- **Cards** (`--card`, 1px `--border`, radius 12px, padding 28px desktop / 20px phone) hold one separate thing: the Zakat summary, a chart, the working, an asset group. Inside a card, rows are divided by hairlines.
- **Ledger rows:** label left, value right, a dotted leader (`--border-strong` at ~55%) between them. A total row gets a solid `--border-strong` rule above it.
- **Footnotes:** explanations use a brass † and a line in 13px muted text at the end of the card, with a "Why?" link where there's more to say.
- **Spacing:** Tailwind's 4px steps. 8 inside controls, 12 between a label and its field, 16–20 between cards, 28 card padding, 40 page top on desktop, 96 between landing sections.
- **Shape:** controls 8px (`--radius`), cards 12px, side panels square on the screen edge, phone sheets 20px at the top. Shadows only on things that float: menus, side panels, sheets.
- **Layout:** sidebar 232px; content padding 56px; landing max 1200px with text near 32rem.

---

## 8. Components

### Buttons: three weights

| Weight | Look | Use |
|---|---|---|
| **Main** | Filled `--action`, 44px (36px small), radius 8 | One per screen: "Record a payment", "Add an asset", "Add gold", "Calculate my Zakat" |
| **Quiet** | Transparent, 1px `--border-strong` outline | The next most useful actions: "Add an asset", "Review figures", "Import a statement", "Try it without signing up", "Cancel" |
| **Link** | Text with a 1px brass underline | Small things: "Why?", "See the record", "Look it up from filings", view switches |

- Put an action next to what it acts on ("+ Add gold or silver" at the end of that group).
- **Group related actions** in a split main button instead of dropping them: "Record a payment ▾" opens *One payment* and *In instalments*.
- Destructive actions are quiet buttons in `--destructive`, always confirmed in the page, never with a browser dialog.
- Loading keeps the button's width and says what's happening ("Saving…"). Disabled is 45% opacity.

### Pills: only for states

Outline pill, 24px tall, a dot and a word, in the state's colour. At most one per item.

| State | Tone |
|---|---|
| Above nisab · Paid in full | `--success` |
| Below nisab | `--muted-foreground` |
| Due in N days (30 or fewer) · Needs a figure | `--warning` |
| Overdue by N days | `--destructive` |

Never as decoration: no "Sample figures", "84% of the year" or "40% paid" pills.

### Counts in the menu

Only for things that need action, in warning text: "Assets · 1 needs a figure". No plain totals.

### Fields and choices

- Visible 14px/600 label, 44px field, radius 8, `--input` border, `--card` background. Helper text 13px muted below.
- **Focus:** 1.5px `--primary` border plus a 3px ring of `--primary` at 18%. **Error:** `--destructive` border and one message saying how to fix it; `aria-invalid` + `aria-describedby`.
- Money fields show the currency and tabular figures. Gold and silver take weight (grams, tola, troy ounces) and purity (24k–14k).
- **Segmented control** for 2–4 options (Gold / Silver): the selected segment is filled `--action`.
- **Switch** for on/off with the consequence written beside it ("I wear it regularly · The Hanafi school counts jewellery you wear…").
- **Choice list** for picking a type: a row with a teal line icon, a name, a one-line consequence ("Counted in full") and a chevron.
- **"Value today" box:** gold-tinted (`--portion` at 18%), the computed value on the right and how it was worked out below it. Updates as the user types.

### Panels and sheets

Adding or editing opens a **side panel** (520px, from the right, page dimmed) on desktop and a **sheet** from the bottom on phones. Steps show as "Add an asset · 1 of 2" with a back link. The footer holds the main button, a quiet Cancel and "Saved to your sheet".

### Feedback

- **Toasts:** bottom-right on desktop, top on phones, with an icon, a title and one line. Success disappears after 4 seconds; errors stay and offer a fix ("Couldn't reach Google Sheets. Your changes are safe on this device. We'll try again in 30 seconds." [Retry]).
- **Empty states:** a dashed card with what will appear and the first action ("No assets yet · Add what you own and we'll work out which parts count." [Add an asset] [Copy from last year]).
- **Loading:** skeletons shaped like the content, never a full-page spinner.

---

## 9. Dates, states and the hard cases

- **The Zakat date** is written in full in the page meta line: "due **1 Ramadan 1448** (8 Feb 2027), **in 58 days**". The date is 600 weight; the countdown is 600 weight in teal while more than 30 days away, warning at 30 days or fewer, destructive when overdue. It becomes a pill only on cards that list the urgent cases.
- **Below nisab:** the big figure is $0 with a calm "Below nisab" pill and a reassuring sentence: what the user owns, today's nisab, and that prices move, so it's worth checking again on their date. (Don't promise that we watch prices for them; we don't.)
- **Paid in full:** "Paid in full" pill, the date and number of recipients, and "See the record".
- **Missing a figure:** totals say "at least", the item is tinted warning at ~5% with a "Needs a figure" pill and a link to fix it, and the menu shows "Assets · 1 needs a figure".
- **Long amounts** step the big figure down a size so they stay on one line.

---

## 10. Data visualisation

- **Asset colours (charts only, fixed order):** `--chart-1` cash, `--chart-2` gold and silver, `--chart-3` stocks and funds, `--chart-4` retirement, `--chart-5` crypto. Labels and values use text colours, never the series colour. Charts sit on cards.
- **"Where your wealth goes" (dashboard):** a card with **Flow · Table** as underlined links.
  - **Flow:** asset nodes on the left in their colours; bands to **Kept** (`--foreground` at 10%) and **Not zakatable** (at 5%); the Zakat share drawn as **1.5px gold threads** into a gold **Zakat due** node with "$X · 2.5%". The gold threads are the only saturated colour in the flow.
  - **Table:** Asset · Value · Not zakatable · Zakatable · Zakat, with a total row. It's the accessible alternative and the default on phones.
- **Breakdown bars** (marketing and reports): one stacked bar of zakatable wealth, 2px gaps, a gold 2.5% sliver at the end of each segment.
- **Progress:** a 2px track with a 4px teal fill, labels below ("Paid $4,500 (40%)" · "Left to pay $6,750").
- Hover tooltips on every chart; one axis per chart; no animation on money.

---

## 11. Navigation and finding features

- **Sidebar (desktop):** the lockup, **Find anything ⌘K**, then *This year · Assets · Debts · Payments · Past years*, a quiet "Tools" label with *Interest · Import a statement · Settings*, and "Saved to your sheet · 2 min ago" at the bottom. The current page is 600 weight with a short brass dash before it.
- **Find anything (⌘K)** searches pages, settings and actions ("add gold", "interest", "change madhab"). It is a shortcut, not the only way to reach anything.
- **Phones:** a bottom tab bar, *This year · Assets · Payments · Past years · More*. More opens the rest of the menu.
- **Where actions live:** the dashboard has "Record a payment ▾", "Add an asset" and "Review figures"; each list page has one main "Add …" button and an "+ Add …" link at the end of each group.

---

## 12. Screen patterns (see `mockups/`)

- **Landing hero:** the lockup and four links with one main button ("Get started"); the headline "Zakat, made *clear.*"; the hero line; **Calculate my Zakat** (main) and **Try it without signing up** (quiet); a hairline and the three proof points in one muted line. On the right, the glazed tile above **This year's working**, a ledger with dotted leaders ending in "Zakat at 2.5%" in serif brass, and a footnote "Sample figures".
- **Dashboard ("Folio 1448"):** the page title and meta line with the countdown; "Add an asset" and "Record a payment ▾" at the top right. **Card 1:** the portion mark, "Zakat due", the "Above nisab" pill, the big serif figure, the paid bar, and a "Next" row (step dashes, "Next: review your figures.", quiet "Review figures"). **Card 2:** Where your wealth goes. **Card 3:** The working, as a ledger ending in the Zakat total.
- **Assets ("What you own"):** "Import a statement" (quiet) and "Add an asset" (main). A summary card (Everything you own · Not zakatable · Zakatable, at least · Zakat on assets in brass), then one card per group (Money, Investments, Gold and silver, Property) with rows: name, a muted line saying how it's counted, Value · Not zakatable · Zakatable, and a ⋯ menu.
- **Add an asset:** step 1 "What is it?" as a grouped choice list; step 2 the type's form, ending in the "Value today" box and "Add gold" / Cancel.
- **Debts ("What you owe"):** "Add a debt" (main). A summary (Total you owe · Taken off this year · Your rule), and rows showing owed, taken off and a one-line reason that names the school. A footnote links to the rule in Settings.

---

## 13. Mobile

Below 768px: the bottom tab bar replaces the sidebar; cards stack with 20px padding; the big figure drops to 56px; buttons go full width with the main button first; the chart opens as the table; add and edit open as bottom sheets with the main button pinned above the home indicator. Touch targets are at least 44px. Toasts appear at the top.

---

## 14. Motion

120ms ease-out for hover, press and focus; 200ms for toggles, tabs and tooltips; 320ms for panels, sheets and page transitions (`--ease-soft`, `--ease-soft-in-out`, `--duration-fast|base|slow`). Panels slide 24px and fade; sheets rise from the bottom. Charts draw in once (400ms). **Money never animates**: no count-ups. With `prefers-reduced-motion`, transitions are instant.

---

## 15. Email

The lockup at 24px on white, left-aligned, with a hairline below. Emails stay light in dark-mode mail apps. One main button in ink. Never put financial figures in an email; the footer says so ("Your financial details stay in your Google Sheet; this email contains none of them").

---

## 16. Onboarding

One decision per screen, a five-step dash bar, Back and Continue on every step, and "Save and finish later". Every answer can be changed later in Settings.

1. **Where should we keep your numbers?** Connect Google Sheets or try without signing up. "Zakatfolio creates one spreadsheet in your Drive and only works with that file. We never see your bank accounts." *Confirm the wording matches the OAuth scope before launch.*
2. **Which madhab do you follow?** The four schools as a choice list, each with its one-line consequence, plus "I'll decide later".
3. **When is your Zakat date?** "I know my date" (Hijri picker with the Gregorian date beside it) · "Use 1 Ramadan each year" · "I'm not sure".
4. **Which nisab should we use?** Gold (87.48 g) or silver (612.36 g), each with today's value; the madhab's usual view first.
5. **What do you own?** Tick the types and answer "Do you have debts due this year?". Amounts are entered on the Assets page.

**Finish:** the dashboard with an empty state for each chosen type and a card offering reminders.

---

## 17. Files in this folder

```
docs/brand/
├── README.md          this guide
├── brand-guide.html   the visual guide (open in a browser)
├── tokens.css         CSS variables (:root / .dark) + Tailwind v4 @theme for globals.css
├── name-clearance.md  domain and trademark findings for "Zakatfolio"
├── mockups/           reference screens: dashboard, hard cases, phone, assets, add an asset, debts (HTML + PNG)
├── logo/              SVG mark, lockups, wordmark, app icons, favicon
└── png/               PNG app icons, favicon.ico and the social image
```
