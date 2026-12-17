import Image from "next/image";

export function AuthShell({ title, eyebrow, children, image }: { title: string; eyebrow: string; children: React.ReactNode; image: string }) {
  return (
    <div className="grid min-h-[100svh] md:grid-cols-2">
      <div className="relative hidden overflow-hidden md:block">
        <Image src={image} alt="" fill priority sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-primary/20" />
        <p className="absolute bottom-10 left-10 max-w-sm font-display text-5xl leading-tight">Wear your <em className="text-primary">identity.</em></p>
      </div>
      <div className="flex items-center justify-center px-6 pb-16 pt-32">
        <div className="w-full max-w-md">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="display mb-10 mt-3 text-5xl md:text-6xl">{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}
