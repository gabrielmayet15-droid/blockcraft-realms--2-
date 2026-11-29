# Cuts the reference art in art/ into the transparent sprites the game loads.
#
#   powershell -ExecutionPolicy Bypass -File tools/extract-sprites.ps1
#
# Outputs:
#   public/sprites/hero/<name>.png   one aligned 196x232 figure per showcase cell
#   public/sprites/gear-icons.png    64x64 item icons from the equipment sheet
#   public/sprites/enemies.png       every enemy animation frame, packed
#   src/game/spriteManifest.ts       frame rectangles for the two atlases

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public class Img {
  public int W, H;
  public byte[] P; // BGRA
  public Img(int w, int h) { W = w; H = h; P = new byte[w * h * 4]; }

  public static Img Load(string path) {
    using (var src = new Bitmap(path))
    using (var bmp = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb)) {
      using (var g = Graphics.FromImage(bmp)) g.DrawImage(src, new Rectangle(0, 0, src.Width, src.Height));
      var img = new Img(bmp.Width, bmp.Height);
      var d = bmp.LockBits(new Rectangle(0, 0, img.W, img.H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      Marshal.Copy(d.Scan0, img.P, 0, img.P.Length);
      bmp.UnlockBits(d);
      return img;
    }
  }

  public void Save(string path) {
    using (var bmp = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
      var d = bmp.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      Marshal.Copy(P, 0, d.Scan0, P.Length);
      bmp.UnlockBits(d);
      bmp.Save(path, ImageFormat.Png);
    }
  }

  public Img Crop(int x, int y, int w, int h) {
    var o = new Img(w, h);
    for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) {
      int sx = x + i, sy = y + j;
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      Buffer.BlockCopy(P, (sy * W + sx) * 4, o.P, (j * w + i) * 4, 4);
    }
    return o;
  }

  public void Blit(Img s, int x, int y) {
    for (int j = 0; j < s.H; j++) for (int i = 0; i < s.W; i++) {
      int dx = x + i, dy = y + j;
      if (dx < 0 || dy < 0 || dx >= W || dy >= H) continue;
      if (s.P[(j * s.W + i) * 4 + 3] == 0) continue;
      Buffer.BlockCopy(s.P, (j * s.W + i) * 4, P, (dy * W + dx) * 4, 4);
    }
  }

  bool IsPaper(int k) { // pale blue-grey sheet background
    int b = P[k], g = P[k + 1], r = P[k + 2];
    return r > 172 && g > 180 && b > 186 && b - r >= 2 && b - r < 34 && Math.Abs(g - r) < 24;
  }
  bool IsExactPaper(int k) {
    return Math.Abs(P[k + 2] - 199) < 11 && Math.Abs(P[k + 1] - 207) < 11 && Math.Abs(P[k] - 213) < 11;
  }

  /** Trims the pale anti-aliasing left around a figure cut from the sheet background. */
  public void Defringe() {
    var kill = new List<int>();
    for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) {
      int k = (y * W + x) * 4;
      if (P[k + 3] == 0) continue;
      bool edge = P[k - 4 + 3] == 0 || P[k + 4 + 3] == 0 || P[k - W * 4 + 3] == 0 || P[k + W * 4 + 3] == 0;
      int b = P[k], g = P[k + 1], r = P[k + 2];
      if (edge && r > 130 && g > 138 && b > 145 && b >= r && b - r < 45) kill.Add(k);
    }
    foreach (int k in kill) P[k + 3] = 0;
  }

  /** Removes blobs that sit entirely above `limit` (cell labels, not crests joined to the figure). */
  public void DropAbove(int limit) {
    var seen = new bool[W * H];
    for (int s = 0; s < W * H; s++) {
      if (seen[s] || P[s * 4 + 3] == 0) continue;
      var region = new List<int>(); int maxY = 0;
      var st = new Stack<int>(); st.Push(s); seen[s] = true;
      while (st.Count > 0) {
        int i = st.Pop(); region.Add(i);
        int px = i % W, py = i / W; if (py > maxY) maxY = py;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
          int nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          int j = ny * W + nx;
          if (seen[j] || P[j * 4 + 3] == 0) continue;
          seen[j] = true; st.Push(j);
        }
      }
      if (maxY < limit) foreach (int i in region) P[i * 4 + 3] = 0;
    }
  }

  /** Clears the grey cell frame in the outer columns of a hero figure. */
  public void ClearSideFrames(int band) {
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      if (x >= band && x < W - band) continue;
      int k = (y * W + x) * 4;
      int b = P[k], g = P[k + 1], r = P[k + 2];
      if (Math.Max(r, Math.Max(g, b)) - Math.Min(r, Math.Min(g, b)) < 40 && r > 75) P[k + 3] = 0;
    }
  }

  /** Erases the cell's bottom edge: pixels matching the frame colour seen beside the figure. */
  public void ClearBottomFrame(int fromY) {
    for (int y = fromY; y < H; y++) {
      int refK = (y * W + 14) * 4;
      if (P[refK + 3] == 0) continue;
      int rb = P[refK], rg = P[refK + 1], rr = P[refK + 2];
      if (Math.Max(rr, Math.Max(rg, rb)) - Math.Min(rr, Math.Min(rg, rb)) > 40 || rr < 80) continue;
      for (int x = 0; x < W; x++) {
        if (x == 14) continue;
        int k = (y * W + x) * 4;
        if (Math.Abs(P[k] - rb) + Math.Abs(P[k + 1] - rg) + Math.Abs(P[k + 2] - rr) < 48) P[k + 3] = 0;
      }
      P[refK + 3] = 0;
    }
  }

  bool IsFrameTone(int k) {
    int b = P[k], g = P[k + 1], r = P[k + 2];
    int max = Math.Max(r, Math.Max(g, b)), min = Math.Min(r, Math.Min(g, b));
    return (max - min < 32 && r > 75 && r < 215) || (Math.Min(r, b) - g > 15 && r > 80 && r < 220 && g > 45);
  }

  /** Removes thin, long, straight grey strokes: leftovers of the cell frames. */
  public void RemoveLines() {
    for (int axis = 0; axis < 2; axis++) {
      int lines = axis == 0 ? H : W, len = axis == 0 ? W : H;
      var cand = new bool[W * H];
      for (int a = 0; a < lines; a++) {
        int start = -1, toned = 0;
        for (int c = 0; c <= len; c++) {
          int i = c < len ? (axis == 0 ? a * W + c : c * W + a) : -1;
          if (i >= 0 && P[i * 4 + 3] != 0) {
            if (start < 0) { start = c; toned = 0; }
            if (IsFrameTone(i * 4)) toned++;
          } else if (start >= 0) {
            if (toned * 10 >= (c - start) * 6 && c - start <= 8) for (int d = start; d < c; d++) cand[axis == 0 ? a * W + d : d * W + a] = true;
            start = -1;
          }
        }
      }
      // keep only candidates that continue for a long way along the other direction
      for (int c = 0; c < len; c++) {
        var run = new List<int>(); int gap = 0;
        for (int a = 0; a <= lines; a++) {
          int i = a < lines ? (axis == 0 ? a * W + c : c * W + a) : -1;
          if (i >= 0 && cand[i]) { run.Add(i); gap = 0; }
          else if (++gap > 2 || i < 0) {
            if (run.Count >= 14) foreach (int j in run) P[j * 4 + 3] = 0;
            run.Clear();
          }
        }
      }
    }
  }

  /** Drops blobs that are only a few pixels wide or tall. */
  public void RemoveSlivers() {
    var seen = new bool[W * H];
    for (int s = 0; s < W * H; s++) {
      if (seen[s] || P[s * 4 + 3] == 0) continue;
      var region = new List<int>(); int x0 = W, y0 = H, x1 = 0, y1 = 0;
      var st = new Stack<int>(); st.Push(s); seen[s] = true;
      while (st.Count > 0) {
        int i = st.Pop(); region.Add(i);
        int px = i % W, py = i / W;
        x0 = Math.Min(x0, px); x1 = Math.Max(x1, px); y0 = Math.Min(y0, py); y1 = Math.Max(y1, py);
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
          int nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          int j = ny * W + nx;
          if (seen[j] || P[j * 4 + 3] == 0) continue;
          seen[j] = true; st.Push(j);
        }
      }
      if (x1 - x0 < 9 && y1 - y0 > 18 || y1 - y0 < 6 && x1 - x0 > 18) foreach (int i in region) P[i * 4 + 3] = 0;
    }
  }

  bool IsMagenta(int k) {
    int b = P[k], g = P[k + 1], r = P[k + 2];
    return r > 150 && b > 150 && g < 120 && Math.Min(r, b) - g > 85;
  }

  /** Clears background reachable from the image edge. */
  public void FloodPaper() {
    var seen = new bool[W * H];
    var q = new Queue<int>();
    for (int x = 0; x < W; x++) { q.Enqueue(x); q.Enqueue((H - 1) * W + x); }
    for (int y = 0; y < H; y++) { q.Enqueue(y * W); q.Enqueue(y * W + W - 1); }
    while (q.Count > 0) {
      int i = q.Dequeue();
      if (seen[i]) continue;
      seen[i] = true;
      int k = i * 4;
      if (P[k + 3] != 0 && !IsPaper(k)) continue;
      P[k + 3] = 0;
      int px = i % W, py = i / W;
      if (px > 0) q.Enqueue(i - 1);
      if (px < W - 1) q.Enqueue(i + 1);
      if (py > 0) q.Enqueue(i - W);
      if (py < H - 1) q.Enqueue(i + W);
    }
  }

  /** Clears pockets of background enclosed by the figure (between arm and body). */
  public void ClearPockets(int minSize) {
    var seen = new bool[W * H];
    for (int s = 0; s < W * H; s++) {
      if (seen[s] || P[s * 4 + 3] == 0 || !IsExactPaper(s * 4)) continue;
      var region = new List<int>();
      var st = new Stack<int>(); st.Push(s); seen[s] = true;
      while (st.Count > 0) {
        int i = st.Pop(); region.Add(i);
        int px = i % W, py = i / W;
        int[] n = { px > 0 ? i - 1 : -1, px < W - 1 ? i + 1 : -1, py > 0 ? i - W : -1, py < H - 1 ? i + W : -1 };
        foreach (int j in n) {
          if (j < 0 || seen[j] || P[j * 4 + 3] == 0 || !IsExactPaper(j * 4)) continue;
          seen[j] = true; st.Push(j);
        }
      }
      if (region.Count >= minSize) foreach (int i in region) P[i * 4 + 3] = 0;
    }
  }

  public void ClearMagenta() {
    for (int i = 0; i < W * H; i++) if (IsMagenta(i * 4)) P[i * 4 + 3] = 0;
  }

  /** Removes the pink halo JPEG compression leaves around keyed sprites. */
  public void Despill() {
    for (int pass = 0; pass < 2; pass++) {
      var kill = new List<int>();
      for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
        int i = y * W + x, k = i * 4;
        if (P[k + 3] == 0) continue;
        bool edge = x == 0 || y == 0 || x == W - 1 || y == H - 1 || P[k - 4 + 3] == 0 || P[k + 4 + 3] == 0
          || P[k - W * 4 + 3] == 0 || P[k + W * 4 + 3] == 0;
        if (!edge) continue;
        int b = P[k], g = P[k + 1], r = P[k + 2];
        int spill = Math.Min(r, b) - g;
        if (spill > 55 && r > 110) kill.Add(i);
        else if (spill > 25 && r > 60) { P[k + 2] = (byte)Math.Max(0, r - spill * 2 / 3); P[k] = (byte)Math.Max(0, b - spill / 3); }
      }
      foreach (int i in kill) P[i * 4 + 3] = 0;
    }
  }

  /** Erases the grey frame drawn around a sheet cell where it runs along the given rectangle. */
  public void EraseFrame(int x0, int y0, int x1, int y1, int band) {
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      bool onV = (Math.Abs(x - x0) <= band || Math.Abs(x - x1) <= band) && y >= y0 - band && y <= y1 + band;
      bool onH = (Math.Abs(y - y0) <= band || Math.Abs(y - y1) <= band) && x >= x0 - band && x <= x1 + band;
      if (!onV && !onH) continue;
      int k = (y * W + x) * 4;
      int b = P[k], g = P[k + 1], r = P[k + 2];
      int max = Math.Max(r, Math.Max(g, b)), min = Math.Min(r, Math.Min(g, b));
      bool frameGrey = max - min < 30 && r > 88 && r < 205;
      bool blend = Math.Min(r, b) - g > 20 && r > 90 && r < 215 && g > 40; // frame bleeding into magenta
      if (frameGrey || blend) P[k + 3] = 0;
    }
  }

  /** Keeps only connected blobs of at least minSize pixels. */
  public void Despeckle(int minSize) {
    var seen = new bool[W * H];
    for (int s = 0; s < W * H; s++) {
      if (seen[s] || P[s * 4 + 3] == 0) continue;
      var region = new List<int>();
      var st = new Stack<int>(); st.Push(s); seen[s] = true;
      while (st.Count > 0) {
        int i = st.Pop(); region.Add(i);
        int px = i % W, py = i / W;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
          int nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          int j = ny * W + nx;
          if (seen[j] || P[j * 4 + 3] == 0) continue;
          seen[j] = true; st.Push(j);
        }
      }
      if (region.Count < minSize) foreach (int i in region) P[i * 4 + 3] = 0;
    }
  }

  public Rectangle Bounds() {
    int x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      if (P[(y * W + x) * 4 + 3] == 0) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return x1 < 0 ? new Rectangle(0, 0, 1, 1) : new Rectangle(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  }

  /** Offset that best lines up `o` with this image inside the reference window. */
  public int[] Align(Img o, int rx, int ry, int rw, int rh, int range) {
    long best = long.MaxValue; int bx = 0, by = 0;
    for (int dy = -range; dy <= range; dy++) for (int dx = -range; dx <= range; dx++) {
      long sum = 0;
      for (int y = ry; y < ry + rh; y += 2) for (int x = rx; x < rx + rw; x += 2) {
        int ox = x - dx, oy = y - dy;
        int ka = (y * W + x) * 4;
        bool oin = ox >= 0 && oy >= 0 && ox < o.W && oy < o.H;
        int kb = oin ? (oy * o.W + ox) * 4 : 0;
        bool a = P[ka + 3] > 0, b = oin && o.P[kb + 3] > 0;
        if (a != b) sum += 240;
        else if (a) sum += Math.Abs(P[ka] - o.P[kb]) + Math.Abs(P[ka + 1] - o.P[kb + 1]) + Math.Abs(P[ka + 2] - o.P[kb + 2]);
      }
      if (sum < best) { best = sum; bx = dx; by = dy; }
    }
    return new int[] { bx, by };
  }

  /** Scales into a size x size square, keeping aspect ratio. */
  public Img Fit(int size) {
    var r = Bounds();
    var c = Crop(r.X, r.Y, r.Width, r.Height);
    float s = Math.Min((float)size / c.W, (float)size / c.H);
    int w = Math.Max(1, (int)Math.Round(c.W * s)), h = Math.Max(1, (int)Math.Round(c.H * s));
    var o = new Img(size, size);
    int ox = (size - w) / 2, oy = (size - h) / 2;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      // area average, alpha weighted
      double ax0 = x / (double)s, ax1 = (x + 1) / (double)s, ay0 = y / (double)s, ay1 = (y + 1) / (double)s;
      double sb = 0, sg = 0, sr = 0, sa = 0, n = 0;
      for (int j = (int)ay0; j < Math.Min(c.H, Math.Ceiling(ay1)); j++)
        for (int i = (int)ax0; i < Math.Min(c.W, Math.Ceiling(ax1)); i++) {
          int k = (j * c.W + i) * 4; double a = c.P[k + 3];
          sb += c.P[k] * a; sg += c.P[k + 1] * a; sr += c.P[k + 2] * a; sa += a; n++;
        }
      if (n == 0 || sa / n < 96) continue;
      int d = ((oy + y) * size + ox + x) * 4;
      o.P[d] = (byte)(sb / sa); o.P[d + 1] = (byte)(sg / sa); o.P[d + 2] = (byte)(sr / sa); o.P[d + 3] = 255;
    }
    return o;
  }
}
'@

$root = Split-Path -Parent $PSScriptRoot
$art = Join-Path $root 'art'
$out = Join-Path $root 'public\sprites'
New-Item -ItemType Directory -Force (Join-Path $out 'hero') | Out-Null

# ---------------------------------------------------------------- hero figures
$show = [Img]::Load((Join-Path $art 'equipment-showcase.jpg'))
$colX = 43, 259, 475, 691, 1117, 1333, 1549, 1765
$rowY = 190, 486, 787, 1091
# name = column, row, alignment window (head, legs or torso: whatever the item leaves alone)
$head = 55, 40, 90, 60
$legs = 55, 150, 90, 70
$cells = [ordered]@{
  'base' = 6,2,$null
  'leather_cap' = 0,0,$legs; 'iron_helmet' = 1,0,$legs; 'gold_helmet' = 2,0,$legs; 'diamond_helmet' = 3,0,$legs
  'leather_tunic' = 4,0,$head; 'iron_chestplate' = 5,0,$head; 'gold_chestplate' = 6,0,$head; 'diamond_chestplate' = 7,0,$head
  'leather_gloves' = 0,1,$head; 'iron_gauntlets' = 1,1,$head; 'gold_gauntlets' = 2,1,$head; 'diamond_gauntlets' = 3,1,$head
  'leather_boots' = 4,1,$head; 'iron_boots' = 5,1,$head; 'gold_boots' = 6,1,$head; 'diamond_boots' = 7,1,$head
  'tool_belt' = 0,2,$head; 'quiver' = 1,2,$head; 'blue_cape' = 2,2,$head; 'mining_lamp_belt' = 3,2,$head
  'green_cloak' = 4,2,$head; 'green_cloak_hood' = 5,2,$legs; 'black_cloak' = 7,2,$head
  'miner_headlamp' = 0,3,$legs; 'goggles' = 1,3,$legs; 'crown' = 2,3,$legs; 'feather_hat' = 3,3,$null
  'wooden_shield' = 4,3,$head; 'iron_shield' = 5,3,$head; 'gold_shield' = 6,3,$head; 'diamond_shield' = 7,3,$head
}
$FW = 196; $FH = 232; $PAD = 22   # headroom for tall crests
function Get-Figure($col, $row, [bool]$metal = $false) {
  $f = $show.Crop($colX[$col], $rowY[$row] - $PAD, $FW, $FH)
  # blank everything above the cell (labels) except the crest overlapping the frame
  $c = $show.Crop($colX[$col] - 6, $rowY[$row] - $PAD, $FW + 12, $FH)
  $f.EraseFrame(-3, ($PAD - 3), ($FW + 1), ($FH + 20), 4)
  for ($y = 0; $y -lt 8; $y++) { for ($x = 0; $x -lt $FW; $x++) { $f.P[($y * $FW + $x) * 4 + 3] = 0 } }   # label text
  for ($y = $FH - 2; $y -lt $FH; $y++) { for ($x = 0; $x -lt $FW; $x++) { $f.P[($y * $FW + $x) * 4 + 3] = 0 } }
  $f.ClearBottomFrame(218)
  $f.ClearSideFrames(7)
  $f.FloodPaper()
  # polished iron is the same pale grey as the paper, so keep its enclosed highlights
  if (-not $metal) { $f.ClearPockets(14) }
  $f.Defringe(); $f.DropAbove(32)
  return $f
}
$base = Get-Figure 6 2
$base.Despeckle(300)
foreach ($name in $cells.Keys) {
  $c = $cells[$name]
  $fig = Get-Figure $c[0] $c[1] ($name -in 'iron_helmet', 'iron_chestplate', 'iron_shield')
  $fig.Despeckle($(if ($name -eq 'feather_hat') { 200 } else { 120 }))
  $dx = 0; $dy = 0
  if ($null -ne $c[2]) {
    $w = $c[2]
    $off = $base.Align($fig, $w[0], ($w[1] + $PAD - 20), $w[2], $w[3], 14)
    $dx = $off[0]; $dy = $off[1]
  }
  $dst = New-Object Img($FW, $FH)
  $dst.Blit($fig, $dx, $dy)
  $dst.Save((Join-Path $out "hero\$name.png"))
  "hero $name offset $dx,$dy"
}

# ---------------------------------------------------------------- gear icons
$sheet = [Img]::Load((Join-Path $art 'equipment-sheet.jpg'))
$gx = @{ a = 20,100,179,258; b = 365,444,523,602; c = 710,790,869,948; d = 1048,1127,1206,1285 }
$gy = 123, 238, 352, 466, 575, 682
# name = group, column, row
$icons = [ordered]@{
  'leather_cap' = 'a',0,0; 'iron_helmet' = 'b',0,0; 'gold_helmet' = 'c',2,0; 'diamond_helmet' = 'd',0,0
  'leather_tunic' = 'a',0,1; 'iron_chestplate' = 'b',0,1; 'gold_chestplate' = 'c',0,1; 'diamond_chestplate' = 'd',0,1
  'leather_gloves' = 'a',0,2; 'iron_gauntlets' = 'b',0,2; 'gold_gauntlets' = 'c',0,2; 'diamond_gauntlets' = 'd',2,2
  'leather_boots' = 'a',1,3; 'iron_boots' = 'b',0,3; 'gold_boots' = 'b',2,3; 'diamond_boots' = 'b',3,3
  'wooden_shield' = 'c',0,5; 'iron_shield' = 'c',2,5; 'gold_shield' = 'd',0,5; 'diamond_shield' = 'd',2,5
  'miner_headlamp' = 'c',1,3; 'ring' = 'c',1,4; 'goggles' = 'd',1,3; 'crown' = 'd',0,4; 'necklace' = 'd',0,3
  'blue_cape' = 'b',1,4; 'green_cloak' = 'b',0,5; 'black_cloak' = 'b',2,5; 'mining_lamp_belt' = 'a',3,5
  'tool_belt' = 'a',0,5; 'quiver' = 'a',2,5; 'backpack' = 'a',3,4
  'red_cape' = 'a',1,4; 'glasses' = 'c',0,3; 'scarf' = 'c',2,3; 'feather_hat' = 'd',2,3; 'flower_hat' = 'd',3,3
  'eyepatch' = 'c',2,4; 'bandana' = 'd',2,4
}
$ICON = 64; $PER = 8
$atlas = New-Object Img(($ICON * $PER), ($ICON * [Math]::Ceiling($icons.Count / $PER)))
$i = 0; $iconNames = @()
foreach ($name in $icons.Keys) {
  $c = $icons[$name]
  $x = $gx[$c[0]][$c[1]]; $y = $gy[$c[2]]
  # crop inside the cell frame
  $cell = $sheet.Crop($x + 3, $y + 3, 64, 64)
  $cell.ClearMagenta()
  $cell.FloodPaper()
  # magenta cells carry a soft pink glow around some items
  $cell.Despill()
  $cell.Despill()
  $cell.RemoveLines()
  $cell.Despeckle(25)
  $atlas.Blit($cell.Fit($ICON), ($i % $PER) * $ICON, [Math]::Floor($i / $PER) * $ICON)
  $iconNames += $name; $i++
}
$atlas.Save((Join-Path $out 'gear-icons.png'))

# ---------------------------------------------------------------- enemies
# Each frame is the cell rectangle: x0, x1 (the row supplies y0, y1) and optional overflow margin.
$enemies = @(
  @{ name='dragon'; sheet='enemy-dragon.jpg'; anims=[ordered]@{
      idle  = ,@(441,641,168,334)
      walk  = @(726,876,168,318),@(884,1033,168,318),@(1041,1190,168,318),@(1198,1345,168,318)
      attack= @(28,219,393,545),@(231,438,393,545),@(441,641,393,545)
      hurt  = ,@(726,926,393,545)
      death = @(726,926,595,743),@(937,1137,595,743),@(1147,1348,595,743) } },
  @{ name='slime'; sheet='enemies-cave.jpg'; anims=[ordered]@{
      idle  = ,@(286,406,167,302)
      walk  = @(421,493,167,302),@(494,566,167,302),@(567,638,167,302),@(640,721,167,302)
      attack= @(737,835,167,302),@(841,945,167,302)
      hurt  = ,@(951,1057,167,302)
      death = @(1072,1158,167,302),@(1165,1251,167,302),@(1258,1345,167,302) } },
  @{ name='bat'; sheet='enemies-cave.jpg'; anims=[ordered]@{
      idle  = ,@(299,429,374,522)
      walk  = @(438,532,374,522),@(536,632,374,522),@(638,728,374,522)
      attack= @(742,868,374,522),@(868,953,374,522)
      hurt  = ,@(962,1058,374,522)
      death = @(1073,1158,374,522),@(1163,1250,374,522),@(1255,1346,374,522) } },
  @{ name='skeleton'; sheet='enemies-cave.jpg'; anims=[ordered]@{
      idle  = ,@(303,442,595,745)
      walk  = @(442,533,595,745),@(539,632,595,745),@(637,729,595,745)
      attack= @(739,860,595,745),@(858,962,595,745)
      hurt  = ,@(969,1078,595,745)
      death = @(1087,1253,595,745),@(1255,1362,595,745) } },
  @{ name='golem'; sheet='enemies-surface.jpg'; anims=[ordered]@{
      idle  = ,@(300,430,167,304)
      walk  = @(442,533,167,304),@(540,632,167,304),@(639,730,167,304)
      attack= @(739,836,167,308),@(841,953,167,308)
      hurt  = ,@(956,1063,167,304)
      death = @(1068,1158,167,304),@(1164,1252,167,304),@(1255,1356,167,308) } },
  @{ name='goblin'; sheet='enemies-surface.jpg'; anims=[ordered]@{
      idle  = ,@(300,433,374,523)
      walk  = @(439,531,374,523),@(537,630,374,523),@(637,729,374,523)
      attack= @(742,868,374,523),@(869,955,374,523)
      hurt  = ,@(963,1062,374,523)
      death = @(1072,1158,374,523),@(1158,1252,374,523),@(1255,1350,374,523) } },
  @{ name='spider'; sheet='enemies-surface.jpg'; anims=[ordered]@{
      idle  = ,@(303,436,595,745)
      walk  = @(440,533,595,745),@(537,633,595,745),@(636,731,595,745)
      attack= @(739,848,595,745),@(848,962,595,745)
      hurt  = ,@(968,1079,595,745)
      death = @(1085,1158,595,745),@(1160,1254,595,745),@(1256,1348,595,745) } }
)

$loaded = @{}
$frames = @()
foreach ($e in $enemies) {
  if (-not $loaded.ContainsKey($e.sheet)) { $loaded[$e.sheet] = [Img]::Load((Join-Path $art $e.sheet)) }
  $s = $loaded[$e.sheet]
  foreach ($anim in $e.anims.Keys) {
    $n = 0
    foreach ($r in $e.anims[$anim]) {
      $x0 = $r[0]; $x1 = $r[1]; $y0 = $r[2]; $y1 = $r[3]
      $M = 3
      $cell = $s.Crop($x0 - $M, $y0 - $M, ($x1 - $x0 + 2 * $M), ($y1 - $y0 + 2 * $M))
      $cell.ClearMagenta()
      $cell.EraseFrame($M, $M, ($x1 - $x0 + $M), ($y1 - $y0 + $M), 4)
      $cell.FloodPaper(); $cell.ClearPockets(30)
      $cell.Despill()
      $cell.RemoveLines()
      $cell.RemoveSlivers()
      $cell.Despeckle(40)
      $b = $cell.Bounds()
      $cut = $cell.Crop($b.X, $b.Y, $b.Width, $b.Height)
      $frames += @{ enemy = $e.name; anim = $anim; img = $cut }
      $n++
    }
  }
}
# shelf packing
$AW = 1024; $x = 0; $y = 0; $shelf = 0
foreach ($f in $frames) {
  if ($x + $f.img.W -gt $AW) { $x = 0; $y += $shelf + 1; $shelf = 0 }
  $f.x = $x; $f.y = $y
  $x += $f.img.W + 1
  if ($f.img.H -gt $shelf) { $shelf = $f.img.H }
}
$ea = New-Object Img($AW, ($y + $shelf))
foreach ($f in $frames) { $ea.Blit($f.img, $f.x, $f.y) }
$ea.Save((Join-Path $out 'enemies.png'))

# ---------------------------------------------------------------- manifest
$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine('// Generated by tools/extract-sprites.ps1 - do not edit by hand.')
[void]$sb.AppendLine('')
[void]$sb.AppendLine("export const GEAR_ICON_SIZE = $ICON;")
[void]$sb.AppendLine("export const GEAR_ICON_COLUMNS = $PER;")
[void]$sb.AppendLine('export const GEAR_ICON_ORDER = [')
foreach ($n in $iconNames) { [void]$sb.AppendLine("  '$n',") }
[void]$sb.AppendLine('] as const;')
[void]$sb.AppendLine('')
[void]$sb.AppendLine('/** [x, y, width, height] of each frame in public/sprites/enemies.png. */')
[void]$sb.AppendLine('export const ENEMY_FRAMES = {')
foreach ($e in $enemies) {
  [void]$sb.AppendLine("  $($e.name): {")
  foreach ($anim in $e.anims.Keys) {
    $list = ($frames | Where-Object { $_.enemy -eq $e.name -and $_.anim -eq $anim } | ForEach-Object { "[$($_.x), $($_.y), $($_.img.W), $($_.img.H)]" }) -join ', '
    [void]$sb.AppendLine("    ${anim}: [$list],")
  }
  [void]$sb.AppendLine('  },')
}
[void]$sb.AppendLine('} as const;')
[System.IO.File]::WriteAllText((Join-Path $root 'src\game\spriteManifest.ts'), $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))
"done: $($cells.Count) hero figures, $($icons.Count) icons, $($frames.Count) enemy frames"
