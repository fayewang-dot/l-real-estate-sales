import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { buildProposalSlug } from "@/lib/slug";
import type { GeneratedContent, Proposal, PropertyInput } from "@/lib/types";

const DATA_DIR = process.env.DATA_DIR?.trim() || path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "proposals.json");

type Store = { proposals: Proposal[] };

function now() {
  return new Date().toISOString();
}

async function readStore(): Promise<Store> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    return JSON.parse(raw) as Store;
  } catch {
    return { proposals: [] };
  }
}

async function writeStore(store: Store): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(store, null, 2), "utf8");
}

function inputToProposal(
  input: PropertyInput,
  partial: Partial<Proposal> & { generated?: GeneratedContent | null }
): Proposal {
  const ts = now();
  return {
    ...input,
    id: partial.id ?? randomUUID(),
    slug: partial.slug ?? buildProposalSlug(input.suburb, input.property_address),
    status: partial.status ?? "draft",
    created_at: partial.created_at ?? ts,
    updated_at: ts,
    published_at: partial.published_at ?? null,
    generated: partial.generated ?? null,
    proposal_language: input.proposal_language ?? "en",
    selected_sales_ids: input.selected_sales_ids ?? [],
  };
}

export async function listProposals(): Promise<Proposal[]> {
  const store = await readStore();
  return store.proposals.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function getProposalById(id: string): Promise<Proposal | null> {
  const store = await readStore();
  return store.proposals.find((p) => p.id === id) ?? null;
}

export async function getProposalBySlug(slug: string): Promise<Proposal | null> {
  const store = await readStore();
  return store.proposals.find((x) => x.slug === slug && x.status === "published") ?? null;
}

export async function createProposal(input: PropertyInput): Promise<Proposal> {
  const store = await readStore();
  const proposal = inputToProposal(input, {});
  store.proposals.push(proposal);
  await writeStore(store);
  return proposal;
}

export async function updateProposal(
  id: string,
  patch: Partial<Proposal>
): Promise<Proposal | null> {
  const store = await readStore();
  const index = store.proposals.findIndex((p) => p.id === id);
  if (index < 0) return null;

  const updated: Proposal = {
    ...store.proposals[index],
    ...patch,
    updated_at: now(),
  };
  store.proposals[index] = updated;
  await writeStore(store);
  return updated;
}

export async function saveGenerated(
  id: string,
  generated: GeneratedContent
): Promise<Proposal | null> {
  return updateProposal(id, { generated });
}

export async function publishProposal(id: string): Promise<Proposal | null> {
  const existing = await getProposalById(id);
  if (!existing) return null;

  const slug =
    existing.status === "published"
      ? existing.slug
      : buildProposalSlug(existing.suburb, existing.property_address);

  return updateProposal(id, {
    status: "published",
    slug,
    published_at: now(),
  });
}
