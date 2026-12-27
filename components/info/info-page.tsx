import type { ReactNode } from 'react';

interface InfoPageProps {
  title: string;
  intro: string;
  children: ReactNode;
}

/** Shared layout of the text pages linked from the footer. */
export function InfoPage({ title, intro, children }: InfoPageProps) {
  return (
    <div className="pt-24 lg:pt-32 container-wrapper-movie px-4 lg:px-0">
      <article className="mx-auto max-w-3xl text-gray-300 leading-relaxed">
        <h1 className="text-3xl font-bold text-white">{title}</h1>
        <p className="mt-4">{intro}</p>
        {children}
      </article>
    </div>
  );
}

export function InfoSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="mt-10 space-y-3">
      <h2 className="text-xl font-semibold text-white">{heading}</h2>
      {children}
    </section>
  );
}
