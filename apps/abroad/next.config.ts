import type { NextConfig } from "next";

import { SITE_HOST } from "./src/lib/site";

const nextConfig: NextConfig = {
  // 비자 서류 조회 공유 코어(모노레포 워크스페이스 패키지)
  transpilePackages: ["@glocare/visa-core"],
  // 운영 도메인이 아닌 주소(미리보기 · vercel.app)는 검색에 내지 않는다
  async headers() {
    return [
      {
        source: "/:path*",
        missing: [{ type: "host", value: SITE_HOST.replaceAll(".", "\\.") }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  experimental: {
    // Node 24 + 이 Next dev 의 jest-worker child_process 가 스폰 직후 죽어
    // 동적 [id] 라우트(학생 상세 등)가 WorkerError 로 500. worker_threads 로 회피.
    workerThreads: true,
    // Route Handler body 한계 (어드민 측이 multipart 로 PDF 전달)
    proxyClientMaxBodySize: "60mb",
    serverActions: {
      // PDF 40MB + 엑셀 5MB 모두 수용
      bodySizeLimit: "45mb",
    },
  },
};

export default nextConfig;
