# Giochi

Collezione di giochi classici in HTML/CSS/JS statico puro. Zero dipendenze, zero backend, supporto touch e PWA offline per iPad.

## Gioca online
**GitHub Pages:** https://morelrubik.github.io/Solitaires/

## Giochi inclusi
### Carte
- **Spider** — 104 carte, 10 colonne (1, 2 o 4 semi)
- **Klondike** — Solitario classico
- **FreeCell** — Solitario strategico con 4 celle libere
- **Pyramid** — Abbina carte che sommano 13
- **Hearts** — Gioco di prese contro IA

### Puzzle & Memoria
- **Prato Fiorito** — Campo minato con modalità bandiera e long-press touch
- **2048** — Griglia scorrevole con supporto swipe
- **Sudoku** — Griglia 9×9 con note, aiuti e 3 difficoltà
- **Memory** — Trova tutte le coppie uguali

## Installazione su iPad (anche offline)
1. Apri il link in **Safari** su iPad.
2. Tocca **Condividi** → **Aggiungi alla schermata Home**.
3. Dopo la prima apertura online, i file in cache restano disponibili anche senza rete.

Salvataggi, record e zoom restano in `localStorage` sul dispositivo.

## Avvio locale
```bash
python -m http.server 8000
```
Apri `http://localhost:8000`.

## Struttura
```text
index.html        Menu principale
shared.css        Stili base e layout HUD
shared.js         Utility condivise, zoom globale e registrazione Service Worker
manifest.json     Configurazione PWA
sw.js             Service Worker per cache offline
icons/            Icone web app e iOS
giochi/*.html     Un file autonomo per ogni gioco
AGENTS.md         Regole stile, touch/iPad e convenzioni per nuovi giochi
```

Per aggiungere un nuovo gioco seguire le regole in [AGENTS.md](AGENTS.md).
