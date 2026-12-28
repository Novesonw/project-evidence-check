import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportView } from "@/components/report-view";
import { getScanStore } from "@/lib/db";

export const dynamic = "force-dynamic";

interface ReportPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ReportPageProps): Promise<Metadata> {
  const { id } = await params;
  const record = getScanStore().getScan(id);
  return {
    title: record ? `${record.report.repo.fullName} 的体检报告` : "没有找到报告",
    robots: { index: false, follow: false },
  };
}

export default async function ReportPage({ params }: ReportPageProps) {
  const { id } = await params;
  const record = getScanStore().getScan(id);
  if (!record) notFound();
  return <ReportView record={record} />;
}
