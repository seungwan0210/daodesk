import type { Metadata } from "next";
import { SketchPage } from "@/components/SketchPage";
import { getTournament, tournaments } from "@/data/tournaments";

type PageProps = {
  params: Promise<{ id: string }>;
};

export const instant = false;

export function generateStaticParams() {
  return tournaments.map((tournament) => ({ id: tournament.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const tournament = getTournament(id);
  return { title: tournament ? `${tournament.title} 현장 스케치` : "현장 스케치" };
}

export default async function TournamentSketchPage({ params }: PageProps) {
  const { id } = await params;
  return <SketchPage id={id} source={getTournament(id) ?? null} />;
}
