**Site: https://elod3.github.io/in-his-presence/**

Aplicația echipei In His Presence: program, oameni, camere, grupe, sarcini. Aceeași pagină, două feluri de link: unul de editare și unul doar de citire. Orice schimbare apare imediat la toți.

Pagina se deschide doar cu linkul întreg primit de la echipă. În repo nu sunt nici date, nici chei.

- `index.html`, `app.js`: aplicația
- `live.js`: legătura WebSocket cu serverul
- `server/`: Cloudflare Worker + Durable Object (`wrangler deploy` din folderul ăsta)
