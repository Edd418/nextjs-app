import Link from "next/link";
import { notFound } from "next/navigation";
import api from "@/lib/api";

async function getAttachment(id) {
  try {
    const res = await api.get(`/attachments/${id}`);
    return res.data.data || res.data;
  } catch (error) {
    if (error.response?.status === 404) {
      notFound();
    }
    throw error;
  }
}

export default async function AttachmentDetail({ params }) {
  const { id } = await params;
  const attachment = await getAttachment(id);
  const createdAt = attachment.created?.human || attachment.created_at;

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Attachments</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Attachment details
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Review the selected attachment record.
        </p>
      </div>

      <div>
        <Link
          href="/attachments"
          className="button-secondary hover:border-slate-400 hover:bg-white"
        >
          &larr; Back to attachments
        </Link>
      </div>

      <article className="surface-card rounded-[1rem] p-6 md:p-8">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            File Path
          </p>
          <h2 className="break-all font-mono text-2xl font-semibold tracking-tight text-slate-950">
            {attachment.file_path}
          </h2>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Attachment ID
            </dt>
            <dd className="mt-2 font-mono text-sm text-slate-950">
              {attachment.id}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Uploaded By
            </dt>
            <dd className="mt-2 text-sm text-slate-950">
              {attachment.uploaded_by?.name ||
                attachment.uploaded_by ||
                "Unknown"}
              {attachment.uploaded_by?.email?.address && (
                <span className="block text-xs text-slate-500">
                  {attachment.uploaded_by.email.address}
                </span>
              )}
            </dd>
          </div>

          {attachment.workspace && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Workspace
              </dt>
              <dd className="mt-2 text-sm text-slate-950">
                {attachment.workspace.name}
                {attachment.workspace.identifier && (
                  <span className="ml-2 font-mono text-xs text-slate-500">
                    ({attachment.workspace.identifier})
                  </span>
                )}
              </dd>
            </div>
          )}

          {attachment.attachmentable_id && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Attached Record
              </dt>
              <dd className="mt-2 font-mono text-sm text-slate-950">
                {attachment.attachmentable_type
                  ? `${attachment.attachmentable_type}: `
                  : ""}
                {attachment.attachmentable_id}
              </dd>
            </div>
          )}

          {createdAt && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Created
              </dt>
              <dd className="mt-2 text-sm text-slate-950">{createdAt}</dd>
            </div>
          )}
        </dl>
      </article>
    </section>
  );
}

export async function generateStaticParams() {
  if (!process.env.NEXT_PUBLIC_API_URL || !process.env.NEXT_PUBLIC_API_TOKEN) {
    return [];
  }
  try {
    const res = await api.get("/attachments");
    const items = res.data.data || res.data || [];
    return items
      .filter((item) => item?.id)
      .map((item) => ({ id: item.id.toString() }));
  } catch (error) {
    console.warn("Unable to pre-generate attachment pages:", error.message);
    return [];
  }
}
