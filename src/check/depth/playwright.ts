// @supersuit/components/check/depth/playwright: the tools that drive a browser page for the depth check.
// shootParts draws a theme's parts page and reads back the picture and the rects; depthCompare writes the
// flat-beside-compiled crop picture; decodePng and encodePng read and write PNGs; the bar math turns
// measured round 1 and round 3 values into thresholds. They take any page with Playwright's setContent,
// evaluate and screenshot, so nothing here imports Playwright. The PNG helpers need `pngjs`, an optional
// peer: install it to use this subpath. `@supersuit/components/check/depth` needs neither.
export * from './shoot.ts'
export * from './crop.ts'
export * from './png.ts'
export * from './bar.ts'
