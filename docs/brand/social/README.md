# Zakatfolio social kit

Profile pictures, Instagram posts and a story, and banners for X, LinkedIn and YouTube. They follow the brand guide in `../README.md`, using the graphite and paper grounds from the premium direction.

- `png/`: the rendered images, named `zakatfolio-<use>-<size>.png`.
- `social.html`: the source for every image. Each one is a `.f` frame sized in pixels.
- `render.js`: re-renders every PNG from `social.html` with Playwright: `node docs/brand/social/render.js`.

The copy, handles, bios and launch plan live in the Claude Doc "Zakatfolio Social Kit".

**Messaging (December 2026):** every image now uses the promise **"Counted with care. Given with heart."** under the tagline. The retired line, "Your numbers stay in your own spreadsheet.", appears nowhere. The promise post is built on the new promise and makes no storage or privacy claim. The privacy line "Never sold. Never shared." isn't used on social yet; add it only once it's true in the terms of service.
