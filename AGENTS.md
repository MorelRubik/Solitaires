# AGENTS.md

## Stack
HTML/CSS/JS statico puro. Zero bundler, zero dipendenze npm, zero backend.

## Struttura
- `index.html`: menu principale (`.games-grid`)
- `shared.css`: stili base (`.hud`, `.btn`, `.mode-switch`, `.stat`, `.modal`, `.toast`, `.global-zoom`)
- `shared.js`: utility `window.Solitari`, zoom globale, registrazione `sw.js`
- `manifest.json`, `sw.js`, `icons/`: supporto PWA / iPad offline
- `giochi/<nome>.html`: un file autonomo per gioco

## Comandi locali
| Task | Comando |
|------|---------|
| Server test PWA | `python -m http.server 8000` |
| Verifica JSON | `node -e "JSON.parse(require('fs').readFileSync('manifest.json','utf8'))"` |
| Verifica JS | `node --check shared.js && node --check sw.js` |

## Nuovo gioco: stile e struttura
- Un solo file `giochi/<nome>.html` con `<link rel="stylesheet" href="../shared.css" />` e `<script src="../shared.js"></script>`.
- Usa `window.Solitari` (`loadJson`, `saveJson`, `createSfx`, `formatTime`, `showToast`, `startConfetti`, `stopConfetti`, `resizeConfetti`, `createCardElement`).
- Override tema solo via CSS custom properties in `:root` (`--gold`, `--gold-dim`, `--glass`, `--glass-border`) + `body` gradient.
- Layout standard: `.app` → `header.hud` (`.hud-left`: link `../index.html`, `.brand`, `.mode-switch`; `.hud-center`: `.stat`; `.hud-right`: `.btn-primary`, audio `.btn-icon`) → `main.table-wrap` → `.board-wrap` (o `.board`).
- Stato partita/record/preferenze in `localStorage` con chiave `solitari_<nome>_v1`.
- Vittoria: `#confettiCanvas` + `.modal-backdrop#victoryModal` + `.toast#toast`.
- Aggiorna **sempre** anche:
  1. Card in `index.html` (`.game-card`)
  2. Lista `ASSETS` in `sw.js` e bump `CACHE_NAME` (`giochi-v2`, ecc.)

## Template `<head>` obbligatorio
```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="theme-color" content="#10131a" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="Giochi" />
<link rel="manifest" href="../manifest.json" />
<link rel="apple-touch-icon" href="../icons/apple-touch-icon.png" />
```

## Regole Touch / iPad (obbligatorie)
- Ogni meccanica deve funzionare **senza** tastiera, mouse o hover.
- Usa Pointer Events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`), non solo `mouse*`.
- Su controlli mouse+touch filtra solo `if (e.pointerType === "mouse" && e.button !== 0) return;`.
- Gestisci sempre `pointercancel` e controlla `e.pointerId` nei drag.
- Imposta `touch-action: none` su aree drag/swipe; `touch-action: manipulation` su pulsanti/celle.
- Azioni secondarie (`contextmenu` / tasto destro): fornisci sempre alternativa touch (toggle HUD o long-press ~420ms).
- Mantieni il supporto `env(safe-area-inset-*)` già definito in `shared.css`.
- Niente `<input>` o popup nativi che attivano zoom iOS; font UI leggibili e target tap comodi.

## Commit Attribution
I commit fatti da AI devono includere:
```
Co-Authored-By: <nome modello agent> <noreply@example.com>
```
