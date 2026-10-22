const nextConfig = {
  async redirects() {
    return [
      {
        source: "/old",
        destination: "/projects",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
