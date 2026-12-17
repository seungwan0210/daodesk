import type { Metadata } from "next";
import { TournamentEntry } from "@/components/TournamentEntry";
import { getTournament, tournaments } from "@/data/tournaments";

type PageProps = {
  params: Promise<{ id: string }>;
};

/** 화면 전체가 대회 주소에 따라 달라서, 이동할 때 그 페이지를 바로 그리게 합니다. */
export const instant = false;

export function generateStaticParams() {
  return tournaments.map((tournament) => ({ id: tournament.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const tournament = getTournament(id);
  return {
    title: tournament ? tournament.title : "대회를 찾을 수 없음",
  };
}

export default async function TournamentEntryPage({ params }: PageProps) {
  const { id } = await params;
  return <TournamentEntry id={id} source={getTournament(id) ?? null} />;
}
