import type { Metadata } from "next";
import { NewsArticle } from "@/components/NewsArticle";
import { getNewsPost, newsPosts } from "@/data/news";

type PageProps = {
  params: Promise<{ id: string }>;
};

/** 화면 전체가 소식 주소에 따라 달라서, 이동할 때 그 페이지를 바로 그리게 합니다. */
export const instant = false;

export function generateStaticParams() {
  return newsPosts.map((post) => ({ id: post.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const post = getNewsPost(id);
  return { title: post ? post.title : "소식을 찾을 수 없음" };
}

export default async function NewsDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <NewsArticle id={id} source={getNewsPost(id) ?? null} />;
}
