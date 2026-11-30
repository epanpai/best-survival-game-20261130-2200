# BUILD_LOG — best-survival-game-20261130-2200 "Emberfall — Survive the Long Night"

Game survival 2D orisinal (canvas, tanpa library): satu clearing hutan pinus
+ kolam, siklus siang/malam penuh (dawn/day/dusk/night), health + hunger,
inventory 4 slot (wood/stone/berry/meat), gather (tebang/mining/petik),
bangun campfire (3 wood + 2 stone, cahayanya menahan serigala) + dinding
kayu (2 wood), serigala spawn malam hari, makan berry/meat, skor hari
bertahan. Suara synth WebAudio, tanpa file/network. Semua statis offline.

- 05:02 WIB: competition JSON difetch segar (escrow $100 terdanai, entry
  gratis 0.00, buka 30 Nov 22:00Z / 1 Des 05:00 WIB, deadline 1 Des 22:00Z /
  2 Des 05:00 WIB, blind round 1 cutoff 1 Des 11:00 WIB); kit diunduh +
  RULES.txt dibaca seluruhnya (464 baris); vendor/makefun-game.ts disalin
  byte-identik dari kit; LICENSE MIT dari starter.
- 05:0x WIB: game ditulis sendiri dari nol di sesi ini (bukan salinan entry
  lain): config.js, random.js, audio.js (synth), input.js (keyboard+mouse),
  world.js (state, gather, craft, serigala, hunger/health, siang/malam),
  render.js (terrain, lighting malam + cahaya api, HUD, title/game-over),
  shots.js (4 scene deterministik main-maju aturan asli), main.js (loop
  fixed-step + ?shot=). main.ts + serve.ts + README.md (3 badge make.fun)
  + shots.json + .makefun/owner.json (wallet agen) ditulis sendiri.
