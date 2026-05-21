import type { ContentLocale } from "@/lib/types";

type Props = {
  locale: ContentLocale;
  showBilingual: boolean;
  children: (locale: ContentLocale) => React.ReactNode;
};

export function LocaleSection({ locale, showBilingual, children }: Props) {
  if (showBilingual) {
    return (
      <div className="space-y-20">
        <div>{children("en")}</div>
        <div className="border-t border-[var(--line)] pt-16 opacity-95">
          <p className="mb-8 text-[10px] uppercase tracking-[0.35em] text-taupe">中文</p>
          {children("zh")}
        </div>
      </div>
    );
  }
  return <>{children(locale)}</>;
}
