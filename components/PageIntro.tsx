export function PageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="mb-8">
      <p className="text-sm font-bold text-clay">{eyebrow}</p>
      <h1 className="mt-1 text-3xl font-black text-foam">{title}</h1>
      <p className="mt-2 max-w-2xl leading-7 text-muted">{description}</p>
    </header>
  );
}
