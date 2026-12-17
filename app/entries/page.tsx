import type { Metadata } from "next";
import { EntryLookup } from "@/components/EntryLookup";

export const metadata: Metadata = {
  title: "엔트리 확인",
};

export default function EntriesPage() {
  return <EntryLookup />;
}
