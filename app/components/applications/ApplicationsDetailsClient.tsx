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
  X,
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
  interviewDate?: string | null;
  followUpDate?: string | null;
  jobType?: string | null;
  jobDescriptionText: string;
  resumeFile: DocumentMetadata | null;
  jobDescriptionFile: DocumentMetadata | null;
  createdAt: string;
  updatedAt: string;
};

type ResumeSuggestion = {
  requirement: string;
  resumeEvidence: string;
  gap: string;
  suggestion: string;
  priority: "high" | "medium" | "low";
};

type ResumeAnalysis = {
  overallAssessment: string;
  suggestions: ResumeSuggestion[];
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
  const [editing, setEditing] = useState(false);
  const [savingChanges, setSavingChanges] = useState(false);
  const [editError, setEditError] = useState("");

  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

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

async function handleResumeAnalysis() {
  setAnalyzing(true);
  setAnalysisError("");
  setAnalysis(null);

  try {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    const response = await axios.post(
      `/api/jobs/${applicationId}/analyze-resume`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const result = response.data?.analysis;

    if (
      !result ||
      typeof result.overallAssessment !== "string" ||
      !Array.isArray(result.suggestions)
    ) {
      throw new Error("The server returned an invalid analysis response.");
    }

    setAnalysis(result);
  } catch (err: unknown) {
    let message = "Unable to analyze your resume. Please try again.";

    if (axios.isAxiosError(err)) {
      message =
        err.response?.data?.message ??
        message;

      if (err.response?.status === 401) {
        message = "Your session has expired. Please log in again.";
      }
    } else if (err instanceof Error) {
      message = err.message;
    }

    setAnalysisError(message);
  } finally {
    setAnalyzing(false);
  }
}
  async function handleEditSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEditError("");

    if (!application) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const payload = {
      company: String(formData.get("company") ?? "").trim(),
      role: String(formData.get("role") ?? "").trim(),
      status: String(formData.get("status") ?? application.status),
      applicationDate: String(formData.get("applicationDate") ?? ""),
      interviewDate: String(formData.get("interviewDate") ?? ""),
      followUpDate: String(formData.get("followUpDate") ?? ""),
      jobType: String(formData.get("jobType") ?? application.jobType ?? "Other"),
      jobDescriptionText: String(
        formData.get("jobDescriptionText") ?? application.jobDescriptionText ?? "",
      ).trim(),
    };

    if (!payload.company || !payload.role || !payload.applicationDate) {
      setEditError("Company, role, and application date are required.");
      return;
    }

    setSavingChanges(true);

    try {
      const token = localStorage.getItem("accessToken");

      if (!token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await axios.patch(
        `/api/jobs/${applicationId}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const updatedApplication = response.data.application;

      setApplication((current) =>
        current
          ? {
              ...current,
              company: updatedApplication.company,
              role: updatedApplication.role,
              status: updatedApplication.status,
              applicationDate: updatedApplication.applicationDate,
              interviewDate: updatedApplication.interviewDate ?? null,
              followUpDate: updatedApplication.followUpDate ?? null,
              jobType: updatedApplication.jobType ?? "Other",
              jobDescriptionText: updatedApplication.jobDescriptionText ?? "",
              updatedAt: updatedApplication.updatedAt ?? current.updatedAt,
            }
          : current,
      );
      setEditing(false);
    } catch (err: unknown) {
      let message = "Could not update this application.";

      if (axios.isAxiosError(err)) {
        message = err.response?.data?.message ?? message;
      } else if (err instanceof Error) {
        message = err.message;
      }

      setEditError(message);
    } finally {
      setSavingChanges(false);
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

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${statusStyles[application.status]}`}
              >
                {application.status}
              </span>

              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Edit
              </button>
            </div>
          </div>

          <div className="mt-7 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 xl:grid-cols-4">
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
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                <CalendarDays size={17} />
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Interview date
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(application.interviewDate ?? "")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Clock3 size={17} />
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Follow-up date
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(application.followUpDate ?? "")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                <BriefcaseBusiness size={17} />
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Job type
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {application.jobType || "Other"}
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

        {/* Resume analysis workspace */}
<section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
  <div className="border-b border-slate-100 p-5 sm:p-7">
    <div className="flex items-start gap-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
        <Sparkles size={21} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
          AI-powered insights
        </p>

        <h2 className="mt-1 text-lg font-bold text-slate-950">
          Resume analysis
        </h2>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Compare your existing resume with this job description.
          Discover missing evidence, relevant skills, and actionable
          improvements based on your actual experience.
        </p>
      </div>
    </div>

    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={() => void handleResumeAnalysis()}
        disabled={
          analyzing ||
          !application.resumeFile ||
          (!application.jobDescriptionFile &&
            !application.jobDescriptionText?.trim())
        }
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Sparkles size={16} />

        {analyzing
          ? "Analyzing your resume..."
          : analysis
            ? "Analyze Again"
            : "Analyze Resume"}
      </button>

      <p className="text-xs leading-5 text-slate-500">
        Your original resume PDF will not be modified.
      </p>
    </div>

    {!application.resumeFile && (
      <p className="mt-3 text-sm text-amber-700">
        Upload a resume PDF before starting the analysis.
      </p>
    )}

    {application.resumeFile &&
      !application.jobDescriptionFile &&
      !application.jobDescriptionText?.trim() && (
        <p className="mt-3 text-sm text-amber-700">
          Add a job description PDF or job description text to continue.
        </p>
      )}
  </div>

  {/* Loading state */}
  {analyzing && (
    <div className="flex items-center gap-4 p-6">
      <div className="h-8 w-8 shrink-0 animate-spin rounded-full border-2 border-slate-200 border-t-violet-600" />

      <div>
        <p className="text-sm font-semibold text-slate-800">
          Analyzing resume against the job description
        </p>

        <p className="mt-1 text-xs leading-5 text-slate-500">
          Extracting relevant information and generating improvement
          suggestions. This may take a little time.
        </p>
      </div>
    </div>
  )}

  {/* Error state */}
  {analysisError && !analyzing && (
    <div
      role="alert"
      className="m-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
    >
      <AlertCircle
        size={19}
        className="mt-0.5 shrink-0 text-rose-600"
      />

      <div>
        <p className="text-sm font-semibold text-rose-800">
          Analysis failed
        </p>

        <p className="mt-1 text-sm leading-6 text-rose-700">
          {analysisError}
        </p>
      </div>
    </div>
  )}

  {/* Analysis results */}
  {analysis && !analyzing && (
    <div className="space-y-6 p-5 sm:p-7">
      {/* Overall assessment */}
      <section className="rounded-xl border border-violet-100 bg-violet-50/60 p-5">
        <div className="flex items-center gap-2">
          <CheckCircle2
            size={19}
            className="text-violet-700"
          />

          <h3 className="text-sm font-bold text-slate-950">
            Overall assessment
          </h3>
        </div>

        <p className="mt-3 text-sm leading-7 text-slate-700">
          {analysis.overallAssessment}
        </p>
      </section>

      {/* Suggestions heading */}
      <div>
        <h3 className="text-base font-bold text-slate-950">
          Improvement suggestions
        </h3>

        <p className="mt-1 text-sm leading-6 text-slate-500">
          Review each requirement and decide which improvements
          accurately reflect your experience.
        </p>
      </div>

      {analysis.suggestions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
          <p className="text-sm font-medium text-slate-700">
            No suggestions were returned.
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Try analyzing again or check the quality of the uploaded
            resume and job description.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {analysis.suggestions.map((item, index) => {
            const priorityStyles = {
              high: "border-rose-200 bg-rose-50 text-rose-700",
              medium:
                "border-amber-200 bg-amber-50 text-amber-700",
              low: "border-emerald-200 bg-emerald-50 text-emerald-700",
            };

            const priority =
              ["high", "medium", "low"].includes(item.priority)
                ? item.priority
                : "medium";

            return (
              <article
                key={`${index}-${item.requirement}`}
                className="rounded-xl border border-slate-200 p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <h4 className="pt-1 text-sm font-bold leading-6 text-slate-900">
                      {item.requirement}
                    </h4>
                  </div>

                  <span
                    className={`w-fit shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                      priorityStyles[priority]
                    }`}
                  >
                    {priority} priority
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Resume evidence
                    </p>

                    <p className="mt-2 break-words text-sm leading-6 text-slate-700">
                      {item.resumeEvidence}
                    </p>
                  </div>

                  <div className="rounded-lg bg-amber-50/70 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                      Identified gap
                    </p>

                    <p className="mt-2 break-words text-sm leading-6 text-slate-700">
                      {item.gap}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-violet-100 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-violet-700">
                    Suggested improvement
                  </p>

                  <p className="mt-2 break-words text-sm leading-6 text-slate-700">
                    {item.suggestion}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-400">
        AI-generated suggestions may be inaccurate. Verify every
        recommendation against your actual skills and experience.
        This analysis does not modify your uploaded resume.
      </p>
    </div>
  )}
</section>

        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-application-details-title"
              className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">
                    Update application
                  </p>
                  <h2
                    id="edit-application-details-title"
                    className="mt-1 text-xl font-bold text-slate-950"
                  >
                    Edit job details
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setEditError("");
                  }}
                  aria-label="Close edit dialog"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleEditSave} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Company
                    </span>
                    <input
                      name="company"
                      defaultValue={application.company}
                      required
                      maxLength={150}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Role
                    </span>
                    <input
                      name="role"
                      defaultValue={application.role}
                      required
                      maxLength={150}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Status
                    </span>
                    <select
                      name="status"
                      defaultValue={application.status}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                    >
                      <option value="Applied">Applied</option>
                      <option value="Interview">Interview</option>
                      <option value="Offer">Offer</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Job type
                    </span>
                    <select
                      name="jobType"
                      defaultValue={application.jobType ?? "Other"}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                    >
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Internship">Internship</option>
                      <option value="Contract">Contract</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Applied date
                    </span>
                    <input
                      name="applicationDate"
                      type="date"
                      defaultValue={application.applicationDate ? new Date(application.applicationDate).toISOString().slice(0, 10) : ""}
                      required
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Interview date
                    </span>
                    <input
                      name="interviewDate"
                      type="date"
                      defaultValue={application.interviewDate ? new Date(application.interviewDate).toISOString().slice(0, 10) : ""}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Follow-up date
                    </span>
                    <input
                      name="followUpDate"
                      type="date"
                      defaultValue={application.followUpDate ? new Date(application.followUpDate).toISOString().slice(0, 10) : ""}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Job description notes
                  </span>
                  <textarea
                    name="jobDescriptionText"
                    defaultValue={application.jobDescriptionText ?? ""}
                    rows={5}
                    maxLength={50000}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </label>

                {editError && (
                  <p role="alert" className="text-sm text-red-600">
                    {editError}
                  </p>
                )}

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setEditError("");
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingChanges}
                    className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingChanges ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        <footer className="py-7 text-center text-xs text-slate-400">
          NextCall Pro · One workspace for every job opportunity.
        </footer>
      </div>
    </main>
  );
}