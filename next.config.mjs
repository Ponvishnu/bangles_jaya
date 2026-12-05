/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  distDir: process.env.NEXT_DIST_DIR || '.next',
  allowedDevOrigins: ['127.0.0.1'],
  images: { remotePatterns: [{ protocol: 'https', hostname: '**.public.blob.vercel-storage.com', pathname: '/**' }] },
  turbopack: { root: process.cwd() },
  experimental: { workerThreads: false, cpus: 2 },
  typescript: { ignoreBuildErrors: true },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), compute-pressure=(self "https://www.youtube-nocookie.com")' },
      { key: 'Content-Security-Policy', value: `default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; script-src 'self' 'unsafe-inline' ${process.env.NODE_ENV==='production'?'':"'unsafe-eval'"} https://checkout.razorpay.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' https:; frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.youtube-nocookie.com; frame-ancestors 'none';` }
    ] }];
  }
};
export default nextConfig;
