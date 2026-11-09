import { execFileSync } from "node:child_process";
import type { NextConfig } from "next";

let buildCommit = "unknown";
try {
  buildCommit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  if (execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim()) buildCommit += "-dirty";
} catch { /* Source archives may not have Git metadata. */ }
const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BUILD_COMMIT: buildCommit },
};
export default nextConfig;
