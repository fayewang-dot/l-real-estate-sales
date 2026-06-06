import Image from "next/image";
import Link from "next/link";

export function BrandLogo({
  href = "/portal",
  size = "header",
  linked = true,
}: {
  href?: string;
  size?: "header" | "login";
  linked?: boolean;
}) {
  const height = size === "login" ? 48 : 36;
  const width = size === "login" ? 240 : 180;

  const logo = (
    <Image
      src="/logo/lre-logo.svg"
      alt="L Real Estate"
      width={width}
      height={height}
      priority
      className="h-auto w-auto"
      style={{ height, width: "auto", maxWidth: width }}
    />
  );

  if (!linked) {
    return <div className="flex items-center justify-center">{logo}</div>;
  }

  return (
    <Link href={href} className="inline-flex items-center shrink-0">
      {logo}
    </Link>
  );
}
