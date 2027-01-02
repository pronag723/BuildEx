const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig = {
  env: { NEXT_PUBLIC_SITE_BUILD: new Date().toISOString() },
  output: "export",
  trailingSlash: true,
  basePath,
  assetPrefix: basePath ? `${basePath}/` : undefined,
  images: {
    unoptimized: true
  },
  turbopack: {
    root: __dirname
  }
};

module.exports = nextConfig;
