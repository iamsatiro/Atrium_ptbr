"use client";

import { use } from "react";
import { PortalProjectView } from "@/modules/portal";

export default function PortalProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <PortalProjectView projectId={id} />;
}
