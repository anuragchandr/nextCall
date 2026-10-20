"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Sparkles,
} from "lucide-react";

type JobStatus = "Applied" | "Interview" | "Offer" | "Rejected";

type DocumentMetadata = {
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
};

type ApplicationDetails = {
  id: string;
  company: string;
  role: string;
  status: JobStatus;
  applicationDate: string;
  jobDescriptionText: string;
  resumeFile: DocumentMetadata | null;
  jobDescriptionFile: DocumentMetadata | null;
  createdAt: string;
  updatedAt: string;
};

type ApplicationDetailsClientProps = {
  applicationId: string;
};


const statusStyles: Record<JobStatus, string> = {
  Applied: "border-sky-200 bg-sky-50 text-sky-700",
  Interview: "border-violet-200 bg-violet-50 text-violet-700",
  Offer: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

type DocumentType = "resume" | "jd";

function DocumentCard({
  title,
  document,
  description,
  documentType,
  onOpen,
  onDownload,
}: {
  title: string;
  document: DocumentMetadata | null;
  description: string;
  documentType: DocumentType;
  onOpen: (type: DocumentType) => void;
  onDownload: (type: DocumentType) => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
          <FileText size={21} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-slate-950">{title}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {description}
          </p>
        </div>

        {document && (
          <CheckCircle2
            size={18}
            className="shrink-0 text-emerald-600"
            aria-label="Document uploaded"
          />
        )}
      </div>

      {document ? (
        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
          <p className="break-all text-sm font-semibold text-slate-800">
            {document.originalName}
          </p>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>{formatFileSize(document.sizeBytes)}</span>
            <span>PDF document</span>
          </div>

          <p className="mt-2 text-xs text-slate-400">
            Uploaded {formatDate(document.uploadedAt)}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpen(documentType)}
              className="rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              View PDF
            </button>

            <button
              type="button"
              onClick={() => onDownload(documentType)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Download PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-5 text-center">
          <p className="text-sm font-medium text-slate-600">
            No document uploaded
          </p>
          <p className="mt-1 text-xs text-slate-400">
            No PDF is attached to this application yet.
          </p>
        </div>
      )}
    </section>
  );
}

function formatDate(value: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}


export default function ApplicationDetailsClient({
  applicationId,
}: ApplicationDetailsClientProps) {
  const [application, setApplication] =
    useState<ApplicationDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchApplication() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("accessToken");

        if (!token) {
          throw new Error("Your session has expired. Please log in again.");
        }

        const response = await axios.get(
          `/api/jobs/${applicationId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (active) {
          setApplication(response.data.application);
        }
      } catch (err: unknown) {
        let message = "Unable to load this application.";

        if (axios.isAxiosError(err)) {
          message =
            err.response?.data?.message ??
            "Unable to load this application.";

          if (err.response?.status === 401) {
            message = "Your session has expired. Please log in again.";
          }

          if (err.response?.status === 404) {
            message =
              "This application does not exist or you do not have access to it.";
          }
        } else if (err instanceof Error) {
          message = err.message;
        }

        if (active) {
          setError(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchApplication();

    return () => {
      active = false;
    };
  }, [applicationId]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fb] px-4">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-violet-600" />
          <p className="mt-4 text-sm text-slate-500">
            Loading application details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !application) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fb] px-4">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <AlertCircle className="mx-auto text-rose-500" size={32} />

          <h1 className="mt-4 text-lg font-bold text-slate-950">
            Could not open application
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || "Application details could not be found."}
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
        </section>
      </main>
    );
  }
  async function handleDocumentAction(
  type: DocumentType,
  action: "view" | "download",
) {
  let previewWindow: Window | null = null;

  // Open a blank tab immediately so the browser does not block the PDF.
  if (action === "view") {
    previewWindow = window.open("about:blank", "_blank");

    if (!previewWindow) {
      setError("Allow pop-ups in your browser to view the PDF.");
      return;
    }

    previewWindow.document.title = "Opening PDF...";
    previewWindow.document.body.innerHTML =
      "<p style='font-family: sans-serif; padding: 24px'>Opening PDF...</p>";
  }

  try {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    const response = await fetch(
      `/api/jobs/${applicationId}/documents?type=${type}${
        action === "download" ? "&download=1" : ""
      }`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.ok) {
      const data = await response.json().catch(() => null);

      throw new Error(
        data?.message || "Could not retrieve this PDF.",
      );
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    if (action === "view") {
      if (!previewWindow || previewWindow.closed) {
        URL.revokeObjectURL(objectUrl);
        setError("The PDF preview tab was closed.");
        return;
      }

      previewWindow.location.href = objectUrl;

      // Keep the URL available while the browser opens the PDF.
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } else {
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download =
        type === "resume" ? "resume.pdf" : "job-description.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
    }
  } catch (err: unknown) {
    if (previewWindow && !previewWindow.closed) {
      previewWindow.close();
    }

    setError(
      err instanceof Error ? err.message : "Could not open the PDF.",
    );
  }
}
  return (
    <main className="min-h-screen bg-[#f7f8fb] text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-7 sm:py-9">
        {/* Breadcrumb */}
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        {/* Application header */}
        <header className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-xl font-bold text-violet-700">
                {application.company.slice(0, 1).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
                  Job application
                </p>

                <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  {application.role}
                </h1>

                <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                  <BriefcaseBusiness size={16} />
                  {application.company}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${statusStyles[application.status]}`}
            >
              {application.status}
            </span>
          </div>

          <div className="mt-7 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                <CalendarDays size={17} />
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Application date
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(application.applicationDate)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                <Clock3 size={17} />
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Last updated
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(application.updatedAt)}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Document workspace */}
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <DocumentCard
  title="Your resume"
  description="The original resume associated with this job application."
  document={application.resumeFile}
  documentType="resume"
  onOpen={(type) => void handleDocumentAction(type, "view")}
  onDownload={(type) => void handleDocumentAction(type, "download")}
/>

          <DocumentCard
  title="Job description"
  description="The job specification associated with this opportunity."
  document={application.jobDescriptionFile}
  documentType="jd"
  onOpen={(type) => void handleDocumentAction(type, "view")}
  onDownload={(type) => void handleDocumentAction(type, "download")}
/>
        </div>

        {/* Saved JD text */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-600">
              <FileText size={19} />
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-950">
                Job description notes
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Text saved with this application
              </p>
            </div>
          </div>

          {application.jobDescriptionText?.trim() ? (
            <div className="mt-5 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">
              {application.jobDescriptionText}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-5">
              <p className="text-sm font-medium text-slate-600">
                No job description text has been added.
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                You can add editing and JD extraction capabilities here later.
              </p>
            </div>
          )}
        </section>

        {/* Future AI workspace */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-violet-200 bg-white">
          <div className="border-b border-violet-100 bg-violet-50/60 p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-violet-700 shadow-sm">
                <Sparkles size={21} />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
                  Future workspace
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-950">
                  Resume analysis & tailoring
                </h2>
              </div>
            </div>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
              Analyze how your resume aligns with this job, identify
              relevant skills, and prepare a tailored resume using your
              actual experience.
            </p>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-3 sm:p-6">
            {[
              {
                number: "01",
                title: "Resume–JD analysis",
                description:
                  "Compare your experience with the job requirements.",
              },
              {
                number: "02",
                title: "Skill gap analysis",
                description:
                  "Identify relevant skills and requirements to improve.",
              },
              {
                number: "03",
                title: "Tailored resume",
                description:
                  "Create and manage a separate resume version for this job.",
              },
            ].map((feature) => (
              <article
                key={feature.number}
                className="rounded-xl border border-slate-100 p-4"
              >
                <span className="text-xs font-bold text-violet-600">
                  {feature.number}
                </span>

                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  {feature.title}
                </h3>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  {feature.description}
                </p>

                <span className="mt-4 inline-flex rounded-md bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-500">
                  Planned
                </span>
              </article>
            ))}
          </div>
        </section>

        <footer className="py-7 text-center text-xs text-slate-400">
          NextCall Pro · One workspace for every job opportunity.
        </footer>
      </div>
    </main>
  );
}