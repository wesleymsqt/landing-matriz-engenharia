# Electrical Engineering · Matriz Engenharia

**[View live](https://wesleymsqt.github.io/landing-matriz-engenharia/)**

Landing page for **Matriz Engenharia**, an electrical engineering consultancy in Sobral and Ubajara (Ceará, Brazil) that designs and installs residential, commercial and industrial electrical systems. The hero is the company's own logo built in Three.js: two red metal brackets that turn into lightning bolts, snapping together on load, with electric arcs jumping between the bolt tips and circuit traces on the floor carrying pulses of energy outward.

The site copy is in Brazilian Portuguese. Every call to action sends the visitor to the company's WhatsApp.

| Desktop | Mobile |
| --- | --- |
| ![Hero on desktop](assets/preview-desktop.jpg) | ![Hero on mobile](assets/preview-mobile.jpg) |

## Sections

1. **Interactive 3D hero**: value proposition, "Solicitar orçamento" (WhatsApp) and "Ver serviços" buttons, and three highlights taken from the company's profile.
2. **Services**: residential and commercial projects, grouped metering (*medição agrupada*), substations, solar PV, motor control centers (CCM), industrial upgrades, CCTV and electrical installation. Each card opens WhatsApp.
3. **Grupo A**: a band for medium-voltage customers who may be paying penalties for low power factor or demand overrun, with a power-factor gauge whose needle is driven by scroll.
4. **How we work**: 4 steps along a "single-line diagram" wire that lights up as you scroll.
5. **Why Matriz**: design and installation by the same team, standards, technical responsibility (ART), local service.
6. **Projects and behind the scenes**: tiles based on the company's Instagram posts, plus a hidden testimonials block for real reviews.
7. **Service area**: Sobral and Ubajara, with an animated route between the two cities.
8. **FAQ** and a **quote form** that writes the WhatsApp message for the visitor (name, city, service, property type, details).

## Visual identity

- **Palette:** graphite `#0c0a0b` / `#131011`, brand red `#9b0008`, button red `#c8101b`, electric glow `#ff3a44`, light paper `#f6f3f1` for reading sections.
- **Typography:** Sora (headings) and Manrope (body). The wordmark uses Montserrat Light, outlined to paths.
- **Logo:** redrawn as clean SVG from the company's profile picture (`assets/logo-horizontal.svg`, `logo-dark-bg.svg`, `logo-light.svg`, `logo-mark.svg`, `favicon.svg`). The mark is one shape plus the same shape rotated 180°, which is how the 3D version is built too.
- **3D metaphor:** the brand mark itself as an energized part, over the copper traces of a circuit board. "Matriz" as the source that energy flows out of.
- **References:** dark electrician sites with a single glowing accent (orange in the references, the brand's red here) and a lighter, card-based construction site for the reading sections.

## Techniques

- Fully procedural scene (no GLB). The mark is an `ExtrudeGeometry` from the same coordinates as the SVG logo, with a bevel and a clearcoat `MeshPhysicalMaterial` (plain `MeshStandardMaterial` in lite mode).
- Intro: the two halves fly in from opposite sides and lock together, triggering a strong arc.
- Electric arcs: `Line2` fat lines (glow + core) regenerated every 45 ms as a jagged path with a short branch, plus a flashing point light and emissive boost on the mark. Arcs fire at random intervals, more often while scrolling, and on click/tap in the hero.
- Neon outline: `Line2` loop on the front face of each half.
- Circuit traces: routed with 45° turns from a seeded random generator, drawn as one `LineSegments` with a custom shader that sends pulses along each trace using its cumulative length. Pads at the ends are a `Points` shader.
- Rising sparks (`Points` shader), additive halo and floor glow from canvas radial gradients.
- Transparent renderer over a CSS gradient, `NeutralToneMapping` to keep the reds true.
- Composition via `camera.setViewOffset`: the mark sits to the right of the text on desktop and below it on mobile.
- Lenis synced with ScrollTrigger and a single render loop on `gsap.ticker`.

## Performance and accessibility

- `pixelRatio` capped at 2 (1.5 on mobile or on CPUs with 4 cores or fewer); in lite mode no antialiasing, fewer bevel segments, half the traces and fewer sparks; no shadow maps.
- Rendering pauses when the hero leaves the viewport or the tab is hidden.
- `prefers-reduced-motion`: no Lenis, no scroll animations, no sparks or arcs animation, and the scene renders only when something changes (gauge, wire and route are shown in their final state).
- SVG logo as a fallback when WebGL is unavailable.
- `dispose()` of geometries, materials, textures and renderer, `ScrollTrigger.kill()` and `lenis.destroy()` on `pagehide`.
- All text is real HTML. The form, the FAQ (`<details>`) and the property-type picker work with the keyboard.

## Content to fill in

Everything the company needs to edit is in [`main.js`](main.js) (`CONFIG`) and [`index.html`](index.html).

| What | Where | Status |
| --- | --- | --- |
| WhatsApp link | `CONFIG.whatsappLink` | `wa.me/message/7XLHPWGN372PL1`, from the Instagram bio. This kind of link does not accept a pre-filled text, so the form copies the message to the clipboard and asks the visitor to paste it. |
| WhatsApp number | `CONFIG.whatsapp` | Empty. Fill it in (digits only, e.g. `5588994242xxxx`) to get pre-filled messages on every button and the number shown on the page. Only part of it is visible on the Instagram posts. |
| Instagram | `CONFIG.instagram` | `@matrizengenhari`. |
| "Há 4 anos" | `index.html`, hero highlights | From the Instagram bio. Update as the years go by. |
| Grupo A, services | `index.html` | Based on the posts and bio. Confirm the wording with the company. |
| Prices | FAQ | "Sob consulta" on purpose. |
| Testimonials | `index.html`, `.quotes` block | Hidden. Only use real reviews, with the client's permission, then remove `hidden`. |
| Photos | `assets/fotos/` | See below. |

### Photos

The project tiles show illustrations until real photos are added. Export them from the company's Instagram (or ask for the originals), save them in `assets/fotos/` with these names, then set `CONFIG.photos = true` in `main.js`:

| File | Tile | Suggested photo |
| --- | --- | --- |
| `ccm-bombas.jpg` | Large tile, CCM | the motor control center for four pumps |
| `visita-tecnica.jpg` | Industrial | industrial site visit |
| `cftv.jpg` | CFTV | team at work, electrical + CCTV |
| `residencial.jpg` | Residential | house facade at night |
| `solar.jpg` | Solar PV | measurement on a solar plant |

Use JPGs around 1200 px on the long side. A missing photo keeps the illustration.

## Running locally

There is no build step. Serve the repository folder with any static server:

```bash
npx serve .
# or
python3 -m http.server 8080
```

Open `http://localhost:8080/` (or the port `serve` prints). Libraries load from jsDelivr with pinned versions (three 0.170.0, gsap 3.12.5, lenis 1.1.13).

## Deploying to GitHub Pages

In **Settings → Pages**, choose *Deploy from a branch*, branch `main`, folder `/ (root)`. The site will be at `https://wesleymsqt.github.io/landing-matriz-engenharia/`.

## License

Code under the [MIT License](LICENSE). The Matriz Engenharia name, logo and photos belong to the company.
