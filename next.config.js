const isGithubActions = Boolean(process.env.GITHUB_ACTIONS);
const isStaticExport = isGithubActions || process.env.STATIC_EXPORT === "true";

let assetPrefix = "";
let basePath = "";

if (isGithubActions && process.env.GITHUB_REPOSITORY) {
  const repo = process.env.GITHUB_REPOSITORY.split("/")[1];
  assetPrefix = `/${repo}/`;
  basePath = `/${repo}`;
}

/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  ...(isStaticExport ? { output: "export", trailingSlash: true } : {}),
  images: {
    unoptimized: true,
  },
  experimental: {
    cpus: 1,
  },
  assetPrefix,
  basePath,
};

module.exports = nextConfig;
