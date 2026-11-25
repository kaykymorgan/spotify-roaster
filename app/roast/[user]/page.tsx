import type { Metadata } from "next";
import RoastResult from "@/components/RoastResult";

type Props = { params: Promise<{ user: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { user } = await params;
  return { title: `Roast de ${decodeURIComponent(user)}` };
}

export default async function RoastPage({ params }: Props) {
  const { user } = await params;
  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-12">
      <RoastResult user={decodeURIComponent(user)} />
    </main>
  );
}
