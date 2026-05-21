import { ProposalWizard } from "@/components/ProposalWizard";
import { SiteHeader } from "@/components/SiteHeader";
import { BRAND_NAME } from "@/lib/brand";

export const metadata = {
  title: `Create presentation — ${BRAND_NAME}`,
};

export default function CreatePage() {
  return (
    <>
      <SiteHeader />
      <ProposalWizard />
    </>
  );
}
