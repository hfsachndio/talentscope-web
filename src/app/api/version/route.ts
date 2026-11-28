import { NextResponse } from "next/server"

/** Build metadata — lets CI wait for the deployment of a specific commit before running E2E. */
export function GET() {
  return NextResponse.json({
    sha: process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
    env: process.env.VERCEL_ENV ?? "development",
  })
}
