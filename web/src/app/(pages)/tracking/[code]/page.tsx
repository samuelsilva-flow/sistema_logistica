import { PublicTrackingClient } from "./PublicTrackingClient";

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function PublicTrackingPage({ params }: PageProps) {
  const { code } = await params;

  return <PublicTrackingClient code={code} />;
}
