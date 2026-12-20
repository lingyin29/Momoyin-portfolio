# Momoyin — Interactive 3D Jelly Portfolio

An interactive, single-page portfolio built by **Momoyin** (`ui.momoyin`) — Frontend Web Developer, UI/UX Designer, and Interactive 3D creator. Designed to turn bold ideas into things you can touch, click, squish, and play with.

**Live Site:** [Add your Vercel URL here]  
**Contact:** lingyin1997@gmail.com

---

## Highlights & Interactions

- **3D Squeezy Jelly Tube & Physics Pile:** Interactive Three.js jelly tube paired with Matter.js physics objects you can toss around.
- **Playful Typography:**
  - **`touch`** squishes like jelly and shouts *"Ouchh!"*
  - **`click`** behaves as a glossy 3D yellow-and-pink jelly button.
  - **`play`** drops down on two legs, runs away, and jumps back into place after 5 seconds.
- **Floating 3D Jelly Balloons:** Glossy Three.js balloons that pop into draggable Matter.js jelly pills (`Figma`, `UI/UX`, `3D`).
- **3D Jelli Flip Cards:** Interactive **Dragon Fire** and **Baby Duck** trading cards with grab, pull, and jelly squish physics (*"Ouchhh!"* reaction included).
- **Recruiter Finale & 3D Jelly Mailbox:** A high-contrast **Strawberry Milk + Deep Wine** Contact stage featuring a **"Hire Me!"** button, a dodging **"Maybe Later"** button, and a shiny 3D mailbox that opens to reveal a pop-out mail invitation.

---

## Featured Work

| # | Project | Category / Note |
| :- | :- | :- |
| 01 | **Oculus uts** | *[Add a short 1-line description]* |
| 02 | **Learnly** | *[Add a short 1-line description]* |
| 03 | **ReFix** | *[Add a short 1-line description]* |
| 04 | **LinguaLink** | *[Add a short 1-line description]* |
| 05 | **Dragon Fire** | Interactive 3D Jelli trading card |
| 06 | **Baby Duck** | Interactive 3D Jelli trading card |

---

## Tech Stack

- **HTML5, CSS3 & Vanilla JavaScript** (no framework or build step required)
- **Three.js `0.159.0`** (local build in `./libs/`) — 3D tube, balloons, squish cards, and mailbox
- **Matter.js `0.19.0`** (local build in `./libs/`) — 2D gravity, collisions, and drag-and-toss physics
- **Deployment:** Vercel

---

## Palette

| Role | Color |
| :- | :- |
| Main Background | `#FFFFFF` |
| Deep Wine Text & Finale | `#3B0418` |
| Hot Pink Jelly | `#FF31B0` |
| Light Yellow Accent | `#F4FFA5` |
| Dark Pink Shadow | `#B00084` |
| Soft Pink | `#FFD3EA` |
| Strawberry Milk Backdrop | `#FFF2F8` |

---

## Running Locally

> **Note:** Opening `index.html` directly via `file://` will trigger a WebGL CORS error (`Tainted canvases may not be loaded`) for the 3D card textures in Chrome and Edge. Always run it through a local HTTP server.

**Option 1 — VS Code Live Server**
1. Open this folder in VS Code.
2. Right-click `index.html` and select **Open with Live Server**.

**Option 2 — Python**
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

---

## Project Structure

```text
momoyin_portfolio/
├── index.html      # Main single-page markup
├── styles.css      # Core styles and interactive animations
├── about.css       # About / section styling
├── scripts/        # Page, physics, and Three.js logic
├── libs/           # Local Three.js (0.159.0) and Matter.js (0.19.0)
├── fonts/          # Local typography files
└── asset/          # Project screenshots and 3D card textures
```

---

© 2026 Momoyin. Curated by **ui.momoyin**.