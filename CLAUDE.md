@AGENTS.md

# tshirt-store — Custom T-Shirt Platform (Frontend)

## Overview
Next.js 16 App Router storefront where customers design custom T-shirts using a Fabric.js canvas editor, then checkout via Medusa.js backend.

## Tech Stack
| Package | Version | Import |
|---|---|---|
| next | 16.2 | App Router + Turbopack |
| react | 19.2 | |
| typescript | 5.x strict | `noImplicitAny`, `strictNullChecks` |
| tailwindcss | 4.x | CSS-first config (no `tailwind.config.js`) |
| shadcn/ui | latest | Components in `src/components/ui/` |
| fabric | 7.2.0 | `import * as fabric from 'fabric'` (NOT `import { fabric }`) |
| zustand | 5.0.12 | `import { create } from 'zustand'` |
| @medusajs/js-sdk | 2.x | Medusa store API client |
| react-hook-form | 7.71 | Uncontrolled forms |
| zod | 4.3 | `import { z } from 'zod'` (v4 stable) |
| @hookform/resolvers | 5.2 | Bridge RHF + Zod |
| three | 0.188 | Only through `import()` of `lib/workshop/player` (home page scene) |
| motion | 12.x | `from "motion/react"` (NOT `framer-motion`) |
| @t3-oss/env-nextjs | latest | Typed env vars |

## Environment Variables
All env vars MUST be accessed via `lib/env.ts` — never use `process.env.X` directly.

```ts
// lib/env.ts uses @t3-oss/env-nextjs + Zod schema
import { env } from "@/lib/env"
env.NEXT_PUBLIC_MEDUSA_URL  // ✅
process.env.NEXT_PUBLIC_MEDUSA_URL  // ❌
```

Variables:
- `NEXT_PUBLIC_MEDUSA_URL` — Medusa backend URL (default: http://localhost:9000)
- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` — Medusa publishable API key
- `NEXT_PUBLIC_STORE_URL` — This store's URL (default: http://localhost:3000)
- `NEXT_PUBLIC_ADMIN_ORIGINS` — Optional. Where else the admin is opened (comma separated), if not on the backend's own address. Only these may frame `/template-preview`

Storage credentials (`S3_*`, `AWS_*`) live in `tshirt-backend`, not here: the store uploads designs to the backend.

## Folder Structure

```
src/
├── app/
│   ├── (store)/
│   │   ├── page.tsx                      # Landing page
│   │   ├── products/page.tsx             # Product listing
│   │   ├── products/[id]/page.tsx        # Product detail
│   │   ├── design/[productId]/page.tsx   # Design editor
│   │   ├── cart/page.tsx
│   │   ├── checkout/page.tsx
│   │   └── checkout/success/page.tsx
│   └── api/
│       └── upload-design/route.ts        # Presigned URL generator
├── components/
│   ├── home/                             # Landing page sections (3D shirt, templates, prices)
│   ├── design-editor/                    # Core feature
│   │   ├── DesignEditorRoot.tsx          # ErrorBoundary wrapper + lazy load
│   │   ├── DesignCanvas.tsx              # Fabric.js canvas on the shirt photo
│   │   ├── TopBar.tsx, ToolRail.tsx, Dock.tsx, SidePanel.tsx
│   │   ├── TemplateList.tsx, LayerList.tsx
│   │   └── SelectionPanel.tsx, TextControls.tsx, SizeControls.tsx
│   ├── preview/                          # Design on photos of people + 3D
│   ├── product/
│   ├── checkout/
│   └── landing/                          # Header, Footer
├── lib/
│   ├── env.ts                            # Typed env vars (Zod + @t3-oss)
│   ├── medusa.ts                         # Medusa SDK singleton
│   ├── canvas/
│   │   ├── fabric-config.ts              # Canvas init config
│   │   ├── export.ts                     # exportToPng + exportToJson
│   │   └── constraints.ts               # Print area bounds
│   ├── site/                             # Brand, menus, home sections, pages from the backend
│   ├── texts/                            # Every interface text, replaceable by the shop
│   ├── workshop/                         # 3D printing scene on the home page (three.js)
│   │   ├── timeline.ts                   # Everything is a function of scene time
│   │   ├── stations/, drop.ts, acting.ts # Machines, the ink drop, what it does
│   │   └── player.ts                     # Scroll picks a step, the clock plays it
│   └── store/
│       └── design.store.ts              # Zustand design state
└── types/
```

## Core Patterns

### Medusa SDK Usage
```ts
// lib/medusa.ts — singleton client
import Medusa from "@medusajs/js-sdk"
import { env } from "@/lib/env"

export const medusa = new Medusa({
  baseUrl: env.NEXT_PUBLIC_MEDUSA_URL,
  publishableKey: env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
})
```

### Medusa SDK — Required Parameters
- **`region_id` is REQUIRED** for any query involving `calculated_price` (products, variants). Without it → runtime error "Missing required pricing context to calculate prices - region_id"
- Always fetch region first, then pass `region_id`:
```ts
async function getRegionId(): Promise<string> {
  const { regions } = await medusa.store.region.list({ limit: 1 })
  return (regions as Array<{ id: string }>)[0].id
}

// Then use in product queries:
const regionId = await getRegionId()
await medusa.store.product.list({ region_id: regionId, fields: "+variants.calculated_price" })
```
- The SDK automatically sends `x-publishable-api-key` header (configured via `publishableKey`)
- When testing API manually (api-tester, curl), you MUST set header `x-publishable-api-key` for `/store/*` routes

### Zustand Design State
```ts
// lib/store/design.store.ts
interface DesignState {
  canvas: fabric.Canvas | null
  productId: string | null
  variantId: string | null
  side: "front" | "back"
  history: string[]          // Fabric JSON snapshots
  historyIndex: number
  activeTool: "select" | "text" | "image" | "shape"
  pngUrl: string | null
  jsonUrl: string | null
}
```
- Use Zustand for ALL design/canvas state — never `useState` for canvas data
- History: store Fabric JSON snapshots, min 20 undo steps

### Design Upload
```ts
// Flow: Client → tshirt-backend → S3/R2 (the store never sees storage credentials)
// 1. PUT {MEDUSA_URL}/store/designs/{designId}/{side}/{png|json|jpg} with the raw bytes
//    (x-publishable-api-key header) → returns { url }
// 2. Store each url in cart line item metadata
// 3. Editing from the cart reads the scene back with GET .../json on the same route,
//    so the bucket needs no CORS rules
```
Helpers: `src/lib/design/upload.ts` (`uploadDesignFile`, `fetchDesignScene`).

### Site Content (brand, menus, home page, pages)
- The shop edits all of it in its admin. `getSite()` in `lib/site/site.ts` is the only way to it (server only, one request
  per render, 30 s fresh). With the backend away the last answer serves for 10 minutes, then the neutral `defaults.ts`.
  `schema.ts` replaces field by field what cannot be used, so a page never breaks on shop content
- **Every server page, layout, `generateMetadata` and route handler that shows words awaits `getSite()` first**: it also puts the
  shop's texts in use. A test checks this
- Colours: five from the shop, the rest from `derive-colors.ts` (ink first, every pair in `readingPairs()` at 4.5 or more), set by `palette.ts` on `<html>`. Use the classes (`bg-pink` = the brand's accent; it brings
  a readable text colour) or the variables, never a hex value. Canvas and three.js ask `brandColor("accent")` in the browser.
  `white` is the colour of cards, dark on a dark site: write `bg-[#fff]` where it has to be white (QR codes), and
  `shade` for lines and words on a light shirt. Ink choices and cloth are not brand colours
- `display` and `poster` headings use the shop's font; `--font-display` stays Big Shoulders, which words are printed in
- Words of any length: `headingSize` and `posterLines` in `fit-text.ts`. Links typed by a shop: `SiteLink`, `safeHref`, `liveLinks`. JSON-LD: `JsonLd`
- The bar above the pages: `AnnouncementBar`. The backend sends it only within its dates; `liveAnnouncement` drops a link that leads nowhere
- Closed shop: `useShopStatus()` and `ClosedNote`. Designing and saving go on, ordering does not (the backend refuses it too)
- Pages are at `/trang/[slug]`. `lib/markdown` makes data of markdown, never HTML. Its time has to grow
  with the text, not its square (`work.steps` in the tests)
- `derive-colors.ts` and `lib/markdown/{blocks,inline,marks}.ts` are the same files in tshirt-backend, `href.ts` is not. After a change copy
  the file and its JSON (`derive-colors.json`, `fixture.json`, with the new SHA-256) there: a test in both repos compares the hashes
- Every request to `/store/*`, pictures included, needs the publishable key

### Interface Texts
No text a visitor can read or hear is written in a component. They are in `lib/texts/catalog/`, and a shop can replace each in its admin.
- Add one: `"cart.empty": "Giỏ còn trống"` in the group of its place, or `["Xoá {name}", "a hint for the shop"]`. Then `t("cart.empty")`,
  `t("cart.remove", { name })`. Keys and placeholders are typed. Aria labels, alt texts and toasts count too
- Never rename a key without need: the shop's own words are stored under it
- A link or bold part inside a sentence: `rich("product.pay", { link: <Link …>{t("product.payLink")}</Link> })`
- At module level `t()` would keep the first answer for ever (ESLint refuses it). Use `lazyTexts({ front: "side.front" })`, which reads on each access
- Vietnamese has no plurals: one text with `{count}`. Where the wording differs (none, one), use two keys and choose in code
- Words that are stored or compared stay data and get a text next to them: a font's `label` is its id in templates and settings, and
  the shop gives it the name customers see. The same goes for colour names. `start.color` names the colour shown first; a garment without it starts with its first one.
  `start.window` lists the colours the product cards show in turn
- Inks, fonts, the home page shirt and its number of colours are settings, not texts: `designSettings()` in `lib/site/design.ts`, edited under
  "Trình thiết kế". Like `t()` it works everywhere but not at module level. They are only an offer: scenes keep their own hex and font family,
  so look a stored font up in `DESIGN_FONTS` (all there are) and list choices with `offeredFonts()`. New words use `defaultFont()`
- A fault only a developer understands is an `InternalError` (`lib/internal-error.ts`): its reason is in `cause`, so customers never read it
- Server and browser each keep one map of replaced texts, set before anything is drawn. An edit shows within 30 s on a new
  page and within a minute in an open tab (on its next navigation or when it is looked at again). Brand and menus of an open tab change on reload
- `no-words-in-code.test.ts` reads all files and fails on a text outside the catalog. Its `DATA` list is for what is no text, such as names of colours
- A noun is a text too ("áo" may become anything), so never compare one: `isShirt(type)`, `garment.shirtType === "other"`
- Order numbers go through `orderNumber()`, and what a customer typed through `orderRef()`: a shop may write "DH-12" for "#12"

### Errors Shown to Visitors
- Every catch ends in `friendlyError(e, t("..."))`. Never show `e.message`: browsers, the SDK and Medusa speak English
- An error we throw ourselves with a text for the customer is a `ShownError`
- The backend sends a stable `code` beside its message, sometimes with `values`. `lib/refusals.ts` holds our text for each; a code it
  does not know shows the backend's message. A new code there gets a line here
- The Medusa SDK drops the code. Use `askStore()` (`lib/backend.ts`) for our own routes and wherever a refusal matters (the lines of a cart, completing it)
- For AI pictures only a `PictureRefusal` counts as the server's answer to a request. Any other fault keeps the `request_key`, with a code or without
- The most of one item (`maxQuantity()`) and products on a page (`selling.perPage` of `getSite()`) are settings of the shop

### Group Orders
- Three kinds, all kept as one cart line per garment with `metadata.group`: many sizes of one design (`lib/groups`), a family with a picture each
  (`lib/family`, page `/group/[productId]`), names and numbers (`lib/names`, in the editor and its preview)
- A group goes into the cart whole through `cart.store.putGroup`, which replaces what it had. Its id stays the same when ordering is tried again:
  a second try after a lost answer must not add a second group. Never change one line of a names or family group by itself
- While files are made the screen is `inert` (`editor-ui.saving`, `family.ordering`): a change made then would not be in what is ordered
- Names: lettering marked `fills: "name" | "number"` (in `KEPT_PROPS`). All pieces share one scene with a sample in it, and have a PNG of their own
  (`names/fill.ts`). The list of a group comes from the cart each time the editor is opened; only a new list is kept in localStorage
- Family: where pictures go comes from `groupSlot`/`alignSlots` in shared, never from the customer. Bags cannot join. A garment that is no
  longer sold stays in an opened group until the customer chooses another (`GoneCard`)
- Fees for a second side and for names are shown by `orderPrice`; the backend sets them

### Design Templates
- They come from the backend; a shop edits them in its admin. `templatesFor(productId?)` in `lib/templates/list.ts` is the only way to list them (server only, kept for 30 s). It answers `[]` when there are none or the backend is away, and the page then leaves that part out. `offeredTemplates` also says which of the two it was
- Pictures go through `/api/design-templates/:id/(picture|thumb)` so they never taint a canvas. The editor embeds them, so a saved scene outlives its template
- `/template-preview` draws lettering for the admin page over `postMessage`. Both sides check the origin, and `next.config.ts` limits who may frame it. Messages: `lib/templates/preview-messages.ts`
- `public/images/template/t*.webp` are only there for scenes saved before templates had a backend

### AI Pictures
- The "Vẽ AI" tool is there only while the backend offers it (`offeredPictures`, server only). The browser talks to the backend, never to an image service
- `lib/ai-pictures/draw.ts` starts a job and waits for it; the state is in `ai-pictures.store`, so closing the panel loses nothing.
  The last job id is in localStorage: a reload finds its pictures again without paying for new ones
- A request whose answer got lost is sent again with the same `request_key`. Make a new key only after the server has answered
- Finished pictures stay on screen until new ones have arrived. Only a 404 means that they are gone from the server
  A 403 or 503 comes before the server looks a key up, so it leaves the key of a lost answer alone
- A chosen picture goes on the shirt as a blob, like a customer's own file, marked `drawn`. The customer only ever has the small
  picture; the backend finds the mark in the saved scene and has it drawn again for the print. So `printedDpi` counts it
  twice as fine (the eight largest on a side, like `MOST` in the backend), and `drawn` has to stay in `KEPT_PROPS`
- Show AI pictures with `DrawnImage`: no saving through a right click or a long press. Screenshots cannot be prevented
- With the bot check on, `person.ts` gets a Cloudflare Turnstile token before every request. The site key comes with the offer.
  Its box is in `PersonCheck`, outside the panel: taking it off the page ends a running check, which then fails at once

### Paying
- `src/lib/payments/` holds the ways to pay (`/store/payment-options`) and the transfer of one order. Amounts at checkout are
  a preview with the server's rounding (`depositOf`); the payment page shows only what the server says
- A transfer is paid after the order exists, on `/orders/[id]/payment`, which asks every few seconds until the money is there
- The answer to "Đặt hàng" can get lost: a completed cart is recovered through `cart.complete` (`findPlacedOrder`), and the id of
  the placed cart is kept (`tshirt_placed_cart`) so the cart page and a second tab can still open the order
- The deposit percentage the customer saw travels in the cart metadata (`deposit_percent`); the server refuses when it changed
- The QR picture for the share sheet comes from `/store/transfer-payments/:id/qr`, because vietqr.app sends no CORS headers

### Discounts
- Every amount comes from the server: `cartTotals` (`lib/cart/totals.ts`) only reads the cart. `afterTier` in the preview is the one estimate
- The chosen way of delivery goes onto the cart at once (`useDelivery`), so `cart.total` is what will be charged. `placeOrder` gets the total
  that was on screen and stops when the server has another one
- Opening the cart or checkout has the server work the discounts out again (`refreshDiscounts`), since the shop may have changed them
- Cart changes run one after the other (`inTurn` in `cart.store`); `pending` dims the amounts meanwhile. `droppedCode` is a code that stopped working by itself
- Codes go through `/store/carts/:id/discount-code`, never through the SDK's promotion calls: the backend refuses those
- Discounts by quantity count everything in the cart. Product page: `offeredTiers` (server, kept 30 s); cart and preview: `useQuantityTiers`
- All texts are in `lib/discounts/words.ts`. An order of 0 dong skips the payment

### 3D Scenes (three.js)
- `src/lib/workshop/` draws the home page process, `src/lib/workshop/order/` the order page. Import `three` only from
  there, and load both with `import()` so that no other page downloads it
- The order scene follows the real print job status; never show a step the order has not reached as done
- Everything moves as a function of scene time, so a round can be tested without a browser

### Error Handling
- Wrap design editor in `<ErrorBoundary>`
- All API route inputs validated with Zod schema
- No `fetch` in components — use lib helpers or custom hooks

## Design Editor Spec

### Canvas Constraints
- Print area is a bounded rectangle on the T-shirt mockup
- Elements outside print area trigger a warning
- Validate print area bounds before export

### Export Flow
1. Validate all elements within print area
2. Export PNG: 3000×3000px, 300 DPI
3. Export JSON: Fabric.js canvas state (for re-editing)
4. Upload the files to the backend (see Design Upload)
5. Store URLs in cart line item metadata:
   ```ts
   { design_png_url: string, design_json_url: string, design_side: "front" | "back" }
   ```

### Fabric.js Rules
- ALWAYS lazy import: `dynamic(() => import(...), { ssr: false })`
- Import: `import * as fabric from 'fabric'` (v7 syntax)
- Never import at top level — will crash SSR

## Next.js 16 Gotchas
- **`params` and `searchParams` are Promises** — must `await` them in page/layout components:
```ts
// ✅ Correct (Next.js 16)
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params
}

// ❌ Wrong (Next.js 14/15 pattern — breaks in 16)
export default function Page({ params }: { params: { id: string } }) {}
```
- Use `<Link>` from `next/link` for navigation — not `<a>` tags (no client-side transitions with `<a>`)
- Read `node_modules/next/dist/docs/` for the latest API docs when unsure

## Coding Rules

1. TypeScript strict — no `any`, no `@ts-ignore`
2. Env vars always via `lib/env.ts`
3. No `fetch` in components — use lib helpers or custom hooks
4. Zustand for design state — no `useState` for canvas/design data
5. Zod schema for all API route input
6. `cn()` for conditional Tailwind classes — no manual string concatenation
7. Fabric.js always lazy imported
8. Validate print area before export
9. Max 200 lines per file — extract if exceeding
10. Absolute imports — `@/components/...` not `../../`
11. Comments in English only
12. Wrap design editor in `<ErrorBoundary>`
13. No visitor-facing text in code: `lib/texts` (see Interface Texts)

## Cross-Repo Dependencies
- `@tshirt-platform/shared` — shared TypeScript types (DesignState, PrintShopWebhookPayload, constants)
- `tshirt-backend` — Medusa.js v2 API at `NEXT_PUBLIC_MEDUSA_URL`
- Communication via Medusa JS SDK (`@medusajs/js-sdk`)
