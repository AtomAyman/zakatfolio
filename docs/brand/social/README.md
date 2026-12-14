# Zakatfolio social kit

Profile pictures, Instagram posts and a story, and banners for X, LinkedIn and YouTube. They follow the brand guide in `../README.md`, using the graphite and paper grounds from the premium direction.

- `png/`: the rendered images, named `zakatfolio-<use>-<size>.png`.
- `social.html`: the source for every image. Each one is a `.f` frame sized in pixels.
- `render.js`: re-renders every PNG from `social.html` with Playwright: `node docs/brand/social/render.js`.

The copy, handles, bios and launch plan live in the Claude Doc "Zakatfolio Social Kit".

**To do:** the promise is now **"Counted with care. Given with heart."** (short form "Given with heart."). The old line, "Your numbers stay in your own spreadsheet.", is retired. It still appears in the tagline and story posts and in the X, LinkedIn, YouTube and link-preview banners, so those need updating and re-rendering. Rework the promise post around the privacy line "Never sold. Never shared.", and only once that's true in the terms of service.
