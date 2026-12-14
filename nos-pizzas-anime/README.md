# Nos Pizzas — animated menu board

- `index.html` — live animated menu (open in any browser / TV stick, fullscreen with F11).
- `nos-pizzas-4k.mp4` / `nos-pizzas-1080p.mp4` — seamless 16 s loop for menu screens (set the player to loop).
- `render.js` — re-render the video: `node render.js` (needs Playwright + ffmpeg).

Each of the 12 pizzas spins on its own axis (top face only, perspective preserved; the crust side stays fixed),
and steam rises from every pizza and both calzones. Prices and text are untouched: they come straight from the original image.
