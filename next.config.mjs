/** @type {import('next').NextConfig} */
const nextConfig = {
  /* Every page is pre-rendered to plain HTML, so `npm run build` produces an
     `out/` folder that runs from any static host — or from a folder on a
     marker's machine with `npm run serve:static`. Nothing here needs a Node
     server at runtime. */
  output: 'export',

  /* Static export writes `/fcfs/1/index.html` rather than `/fcfs/1.html`,
     which is what lets the exported folder be served without URL rewriting. */
  trailingSlash: true,

  images: { unoptimized: true }
};

export default nextConfig;
