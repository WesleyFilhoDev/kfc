// Site estático (output: 'export'): funciona na Vercel e no GitHub Pages.
// No GitHub Pages o site fica em /kfc, então o workflow define NEXT_PUBLIC_BASE_PATH=/kfc.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
