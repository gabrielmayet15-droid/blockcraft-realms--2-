# Blockcraft Realms

A 2D procedural sandbox block-building game with mining, crafting, dynamic lighting, day-night cycles, equipment, monsters, creative mode, and shared multiplayer realms.

---

## How to Play

### 1. Starting a Realm
- **Seed:** Enter any number or text in the **Realm Generation Seed** box (or click **Random**) to generate a 256×128 procedural world with rolling hills, beaches, water, trees, and underground caverns.
- **Single-Player:** Click **Start New Realm** to begin, or **Continue Saved Realm** to resume your locally saved world. You can optionally sign in with Google to sync saves to the cloud.
- **Multiplayer (Play Together):** Click **Host Realm** to generate a 4-letter room code, then share it with friends so they can click **Join** and build in the same world together. *(Monsters are disabled in shared realms.)*

---

### 2. Controls

#### Keyboard & Mouse
| Input | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Walk left / right |
| `Shift` | Sprint |
| `W` / `Space` / `↑` | Jump / swim up / climb ladders (fly up in Creative Mode) |
| `S` / `↓` | Climb down ladders (fly down in Creative Mode) |
| `Left Click` (hold) | Mine block / attack monster |
| `F` | Attack nearest monster |
| `Right Click` | Place selected block / eat food (e.g., Apples) |
| `1` – `9` or `Mouse Wheel` | Select hotbar slot |
| `E` | Open Inventory, Equipment & Crafting |
| `C` | Toggle Creative Mode (flight + unlimited blocks) |
| `F3` | Toggle FPS & diagnostics |
| `Esc` | Pause / Resume menu |

#### Touch Controls (Mobile & Tablet)
On touch devices, an on-screen D-pad, **Jump / Swim** button, **Inventory** button, and a **MINE / PLACE** mode toggle appear automatically.

---

### 3. Survival, Mining & Crafting
You start each new realm with a starter kit: **8 Oak Logs**, **8 Torches**, and **3 Apples**.

1. **Gather & Mine:** Chop trees for logs, dig dirt and sand, and mine stone and ores (**Coal**, **Iron**, **Gold**, **Diamond**). Higher-tier ores require stronger pickaxes (`Wood` → `Stone` → `Iron` → `Diamond`), and axes chop wood faster.
2. **Craft by Hand (`E`):** Turn logs into **Oak Planks** and **Sticks**, craft **Torches** and **Ladders**, weave plant fiber into **Cloth**, grind **Dyes**, and craft a **Crafting Table**.
3. **Use Crafting Stations:**
   - **Crafting Table:** Place it in the world and stand near it to unlock tools, armor, shields, accessories, and building blocks.
   - **Furnace:** Place it and stand near it to smelt ores into ingots and craft metal/glass items.
4. **Light the Caves:** Place **Torches** or **Lanterns** as you dig deeper so you can see in dark caverns.

---

### 4. Equipment & Perks
Open your inventory (`E`) and click any wearable item to equip it into one of **7 body slots** (`Head`, `Body`, `Hands`, `Feet`, `Shield`, `Trinket`, `Back`):
- **Armor & Shields:** Reduce incoming damage (up to 80%).
- **Boots & Feather Hat:** Soften fall damage.
- **Miner Headlamp & Mining Lamp Belt:** Emit light around you in dark caves.
- **Ring & Flower Hat:** Speed up natural health regeneration.

---

### 5. Day-Night Cycle & Combat
- **Health & Healing:** You have 20 health (10 hearts). Right-click while holding an **Apple** to restore health, or let it regenerate naturally over time.
- **Monsters:** At night on the surface and inside underground caves, you may encounter **Cave Slimes**, **Forest Spiders**, **Goblin Bandits**, **Giant Cave Bats**, **Skeleton Miners**, **Stone Golems**, and deep underground, the **Crystal Dragon** boss. Defeating monsters drops loot such as fiber, leather, feathers, coal, ingots, apples, and diamonds.
- **Respawn:** If your health reaches 0, you faint and wake up back at the world spawn with full health—your inventory is kept.
- **Peaceful Exploration:** You can toggle monsters on or off anytime from the **Pause Menu** (`Esc`).

---

### 6. Creative Mode
Press `C` (or toggle **Creative Mode** in the Pause Menu) to fly freely in any direction, take no damage, and access all blocks, tools, and gear from the **Creative** tab in the inventory (`E`).

---

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open the local URL shown in your terminal (default: `http://localhost:3000`).

### Other Scripts
- `npm run build` — Build for production into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Type-check with TypeScript (`tsc --noEmit`)
