import { LandingPage } from "@/components/LandingPage";
import { getRuntimeCapabilities } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const capabilities = getRuntimeCapabilities();

  return <LandingPage capabilities={capabilities} />;
}
