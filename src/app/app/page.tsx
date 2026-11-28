import { WorkspaceShell } from "@/components/WorkspaceShell";
import { getRuntimeCapabilities } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function AssistantAppPage() {
  const capabilities = getRuntimeCapabilities();

  return <WorkspaceShell capabilities={capabilities} />;
}
