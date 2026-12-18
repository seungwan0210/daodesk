import { DartMark } from "@/components/DartMark";

/** 사진·영상이 없을 때 카드와 빈 칸이 같은 모양으로 남게 합니다. */
export function Placeholder({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-[#f3f3f3] px-4 text-[#111111] ${className}`}>
      <DartMark className="h-8 w-8" />
      {label ? <p className="max-w-[14rem] text-center text-sm font-medium leading-5">{label}</p> : null}
    </div>
  );
}
