import { NextResponse } from "next/server";
import { getRuntimeCapabilities } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const capabilities = getRuntimeCapabilities();

  return NextResponse.json(
    {
      status: "ok",
      app: "buzurg-suraksha",
      version: "0.1.0",
      analysisMode: capabilities.analysisMode,
      capabilities,
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
