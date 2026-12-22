import type { NextConfig } from "next";

// GitHub Pages phục vụ app ở /d-toeic; CI đặt NEXT_PUBLIC_BASE_PATH=/d-toeic, máy cá nhân để trống.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
