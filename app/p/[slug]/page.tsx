import { notFound } from "next/navigation";
import { LanguageProvider } from "@/components/LanguageProvider";
import { PrestigePresentation } from "@/components/PrestigePresentation";
import { BRAND_NAME } from "@/lib/brand";
import { publicShareUrl } from "@/lib/share-url";
import { buildPresentationData } from "@/lib/presentation";
import { getProposalBySlug } from "@/lib/store";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const proposal = await getProposalBySlug(slug);
  if (!proposal) return { title: "Presentation not found" };
  return {
    title: `${proposal.property_address} — ${BRAND_NAME}`,
    description: `Prestige listing presentation for ${proposal.suburb}, Melbourne.`,
  };
}

export default async function PublicProposalPage({ params }: Props) {
  const { slug } = await params;
  const proposal = await getProposalBySlug(slug);
  if (!proposal) notFound();

  const data = await buildPresentationData(proposal);

  return (
    <LanguageProvider defaultProposalLanguage={proposal.proposal_language}>
      <PrestigePresentation
        data={data}
        shareUrl={publicShareUrl(slug)}
        showToolbar
      />
    </LanguageProvider>
  );
}
