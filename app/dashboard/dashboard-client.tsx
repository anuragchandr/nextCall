"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileText,
  Filter,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  Target,
  TrendingUp,
  UserRound,
  Trash2,
  X,
} from "lucide-react";

import Link from "next/link";

type JobStatus = "Applied" | "Interview" | "Offer" | "Rejected";

type Application = {
  id: string;
  company: string;
  role: string;
  initials: string;
  color: string;
  status: JobStatus;
  date: string;
  applicationDateISO: string;
  interviewDateISO?: string | null;
  followUpDateISO?: string | null;
  type: string;
  jobDescriptionText?: string;
  hasResume?: boolean;
  hasJdPdf?: boolean;
};

type NewApplicationInput = {
  company: string;
  role: string;
  status: Application["status"];
  jobDescriptionText: string;
  applicationDate?: string;
  interviewDate?: string | null;
  followUpDate?: string | null;
  jobType?: string;
};

type UserProfile = {
  id: string;
  fullName: string;
  email: string;
  isPro?: boolean;
};

type AddApplicationModalProps = {
  onClose: () => void;
  onAdd: (input: NewApplicationInput) => Promise<{ id: string }>;
};

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Applications", icon: BriefcaseBusiness },
  { label: "Calendar", icon: CalendarDays },
  { label: "Analytics", icon: Activity },
];

const secondaryNavigation = [
  { label: "Profile", icon: UserRound },
  { label: "Settings", icon: Settings2 },
];

type MonthlyActivity = {
  month: string;
  year: number;
  applied: number;
  interviews: number;
};

function getMonthlyActivity(
  applications: Application[],
): MonthlyActivity[] {
  const now = new Date();

  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - (5 - index),
      1,
    );

    const year = date.getFullYear();
    const monthIndex = date.getMonth();

    const monthlyApplications = applications.filter((application) => {
      if (!application.applicationDateISO) {
        return false;
      }

      const applicationDate = new Date(application.applicationDateISO);

      if (Number.isNaN(applicationDate.getTime())) {
        return false;
      }

      return (
        applicationDate.getFullYear() === year &&
        applicationDate.getMonth() === monthIndex
      );
    });

    return {
      month: date.toLocaleDateString("en-IN", { month: "short" }),
      year,
      applied: monthlyApplications.length,
      interviews: monthlyApplications.filter(
        (application) => application.status === "Interview",
      ).length,
    };
  });
}

function getDateInputValue(value?: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDisplayDate(value?: string | null) {
  if (!value) {
    return "Not set";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not set";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function mapApiApplication(application: {
  _id: string;
  company: string;
  role: string;
  status: JobStatus;
  applicationDate?: string | null;
  interviewDate?: string | null;
  followUpDate?: string | null;
  jobType?: string | null;
  jobDescriptionText?: string;
}): Application {
  const applicationDate = application.applicationDate
    ? new Date(application.applicationDate)
    : null;

  const applicationDateISO =
    applicationDate && !Number.isNaN(applicationDate.getTime())
      ? applicationDate.toISOString()
      : "";

  return {
    id: application._id,
    company: application.company,
    role: application.role,
    initials: application.company.slice(0, 1).toUpperCase(),
    color: "bg-violet-100 text-violet-700",
    status: application.status,
    date: getDisplayDate(application.applicationDate),
    applicationDateISO,
    interviewDateISO: getDateInputValue(application.interviewDate),
    followUpDateISO: getDateInputValue(application.followUpDate),
    type: application.jobType || "Other",
    jobDescriptionText: application.jobDescriptionText,
  };
}

function getPipelineGradient(
  counts: Record<JobStatus, number>,
): string {
  const total = Object.values(counts).reduce(
    (sum, count) => sum + count,
    0,
  );

  if (total === 0) {
    return "conic-gradient(#e2e8f0 0deg 360deg)";
  }

  const segments: Array<[string, number]> = [
    ["#8b5cf6", counts.Applied],
    ["#38bdf8", counts.Interview],
    ["#34d399", counts.Offer],
    ["#fb7185", counts.Rejected],
  ];

  let currentAngle = 0;

  const gradientSegments = segments.map(([color, count]) => {
    const nextAngle = currentAngle + (count / total) * 360;
    const segment = `${color} ${currentAngle}deg ${nextAngle}deg`;

    currentAngle = nextAngle;

    return segment;
  });

  return `conic-gradient(${gradientSegments.join(", ")})`;
}

function StatusBadge({ status }: { status: JobStatus }) {
  const styles: Record<JobStatus, string> = {
    Applied: "bg-slate-100 text-slate-700",
    Interview: "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200",
    Offer: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    Rejected: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function Sidebar({
  open,
  onClose,
  profile,
}: {
  open: boolean;
  onClose: () => void;
  profile: UserProfile | null;
}) {
  return (
    <>
      {open && (
        <button
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-6">
          <a
            href="/dashboard"
            className="flex items-center gap-3"
            aria-label="JobTrack Pro home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white">
              <Target size={20} strokeWidth={2.2} />
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight text-slate-950">
                Nextcall<span className="text-violet-600"> Pro</span>
              </span>
              <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
                Career workspace
              </span>
            </span>
          </a>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-4 pt-7">
          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>
          <nav className="space-y-1" aria-label="Main navigation">
            {navigation.map(({ label, icon: Icon, active }) => (
              <a
                key={label}
                href={active ? "/dashboard" : "#"}
                aria-disabled={!active}
                title={
                  active ? undefined : "Coming in a later development phase"
                }
                onClick={(event) => {
                  if (!active) event.preventDefault();
                  onClose();
                }}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${active ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{label}</span>
                {label === "Applications" && (
                  <span
                    className={`ml-auto rounded-md px-1.5 py-0.5 text-[10px] ${active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500"}`}
                  >
                    42
                  </span>
                )}
              </a>
            ))}
          </nav>
        </div>

        <div className="px-4 pt-8">
          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Personal
          </p>
          <nav className="space-y-1" aria-label="Personal navigation">
            {secondaryNavigation.map(({ label, icon: Icon }) => (
              <a
                key={label}
                href="#"
                aria-disabled="true"
                title="Coming in a later development phase"
                onClick={(event) => {
                  event.preventDefault();
                  onClose();
                }}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
              >
                <Icon size={17} strokeWidth={1.8} />
                {label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-slate-800">
              <CircleHelp size={16} />
              <span className="text-xs font-semibold">Need a hand?</span>
            </div>
            <p className="text-xs leading-5 text-slate-500">
              Keep your search organised. One application at a time.
            </p>
            <button className="mt-3 flex items-center gap-1 text-xs font-semibold text-slate-800 hover:text-violet-700">
              View quick guide <ArrowRight size={13} />
            </button>
          </div>
          <div className="mt-4 flex items-center gap-3 border-t border-slate-200 pt-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
              {profile ? getInitials(profile.fullName) : "U"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">
                {profile?.fullName || "User"}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {profile?.isPro ? "Pro account" : "Student account"}
              </p>
            </div>
            <button
              aria-label="Account options"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-200"
            >
              <MoreHorizontal size={17} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function AddApplicationModal({
  onClose,
  onAdd,
}: AddApplicationModalProps) {
  const [company, setCompany] = React.useState("");
  const [role, setRole] = React.useState("");
  const [status, setStatus] =
    React.useState<Application["status"]>("Applied");
  const [jobType, setJobType] = React.useState("Full-time");
  const [applicationDate, setApplicationDate] = React.useState(
    new Date().toISOString().slice(0, 10),
  );
  const [interviewDate, setInterviewDate] = React.useState("");
  const [followUpDate, setFollowUpDate] = React.useState("");

  const [jobDescriptionText, setJobDescriptionText] = React.useState("");
  const [jobDescriptionFile, setJobDescriptionFile] =
    React.useState<File | null>(null);
  const [resumeFile, setResumeFile] = React.useState<File | null>(null);

  const [saving, setSaving] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");

  
async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setSubmitError("");

  const cleanCompany = company.trim();
  const cleanRole = role.trim();
  const cleanJdText = jobDescriptionText.trim();

  if (!cleanCompany || !cleanRole) {
    setSubmitError("Please enter the company and role.");
    return;
  }

  if (!applicationDate) {
    setSubmitError("Please select the application date.");
    return;
  }

  if (!resumeFile) {
    setSubmitError("Please upload your resume PDF.");
    return;
  }

  setSaving(true);

  try {
    // Step 1: Create the application.
    const createdApplication = await onAdd({
      company: cleanCompany,
      role: cleanRole,
      status,
      jobDescriptionText: cleanJdText,
      applicationDate,
      interviewDate: interviewDate || null,
      followUpDate: followUpDate || null,
      jobType,
    });

    // Step 2: Upload the resume and optional JD.
    const formData = new FormData();

    formData.append("resumePdf", resumeFile);

    if (jobDescriptionFile) {
      formData.append("jdPdf", jobDescriptionFile);
    }

    if (cleanJdText) {
      formData.append("jdText", cleanJdText);
    }

    const token = localStorage.getItem("accessToken");

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    const response = await axios.post(
      `/api/jobs/${createdApplication.id}/documents`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.status !== 200) {
      throw new Error("Failed to upload documents.");
    }

    toast.success("Application and documents saved successfully.");
    onClose();
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      setSubmitError(
        error.response?.data?.message ??
          "Failed to save the application or upload documents."
      );
    } else if (error instanceof Error) {
      setSubmitError(error.message);
    } else {
      setSubmitError("An unexpected error occurred.");
    }
  } finally {
    setSaving(false);
  }
}

  const inputClass =
    "w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-application-title"
        className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
              Job tracker
            </p>
            <h2
              id="add-application-title"
              className="mt-1 text-xl font-bold tracking-tight text-slate-950"
            >
              Add an application
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Save the job details and prepare a resume tailored to this role.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Company *
              </span>
              <input
                autoFocus
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                placeholder="e.g. Adobe"
                required
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Job title *
              </span>
              <input
                value={role}
                onChange={(event) => setRole(event.target.value)}
                placeholder="e.g. Software Engineer Intern"
                required
                className={inputClass}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Application status
              </span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as JobStatus)}
                className={`${inputClass} bg-white`}
              >
                <option>Applied</option>
                <option>Interview</option>
                <option>Offer</option>
                <option>Rejected</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Job type
              </span>
              <select
                value={jobType}
                onChange={(event) => setJobType(event.target.value)}
                className={`${inputClass} bg-white`}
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
                Applied date *
              </span>
              <input
                type="date"
                value={applicationDate}
                onChange={(event) => setApplicationDate(event.target.value)}
                required
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Interview date
              </span>
              <input
                type="date"
                value={interviewDate}
                onChange={(event) => setInterviewDate(event.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Follow-up date
              </span>
              <input
                type="date"
                value={followUpDate}
                onChange={(event) => setFollowUpDate(event.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-bold text-slate-900">
              Resume tailoring
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Add the job description and your resume to prepare for AI-assisted
              tailoring.
            </p>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Job description
            </span>
            <textarea
              value={jobDescriptionText}
              onChange={(event) => setJobDescriptionText(event.target.value)}
              rows={4}
              placeholder="Paste the job description here: responsibilities, required skills, qualifications..."
              className={`${inputClass} resize-y`}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Or upload the job description
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => {
                setJobDescriptionFile(event.target.files?.[0] ?? null);
                const file = event.target.files?.[0] ?? null;

                if (file && file.size > 10 * 1024 * 1024) {
                  setSubmitError("PDF files must be 10 MB or smaller.");
                  event.target.value = "";
                  return;
                }

                setSubmitError("");
                setJobDescriptionFile(file);
              }}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-violet-700 hover:file:bg-violet-100"
            />
            {jobDescriptionFile && (
              <p className="mt-2 flex items-center gap-2 text-xs text-emerald-700">
                <FileText size={14} />
                <span className="break-all">{jobDescriptionFile.name}</span>
              </p>
            )}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Resume
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
            required
            onChange={(event) => {
              setResumeFile(event.target.files?.[0] ?? null);
              const file = event.target.files?.[0] ?? null;

              if (file && file.size > 10 * 1024 * 1024) {
                setSubmitError("PDF files must be 10 MB or smaller.");
                event.target.value = "";
                return;
              }

              setSubmitError("");
              setResumeFile(file);
            }}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
            />
            {resumeFile && (
              <p className="mt-2 flex items-center gap-2 text-xs text-emerald-700">
                <FileText size={14} />
                <span className="break-all">{resumeFile.name}</span>
              </p>
            )}
          </label>
          {submitError && (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save application"}
            </button>
          </div>

         
        </form>
      </section>
    </div>
  );
}



function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U";
}

export default function DashboardClient() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [applications, setApplications] = useState<Application[]>([]);
  const [loadingApplications, setLoadingApplications] = useState(true);
  const [applicationsError, setApplicationsError] = useState("");
  const [showAllApplications, setShowAllApplications] = useState(false);
  const [openDeleteMenuId, setOpenDeleteMenuId] = useState<string | null>(null);
  const [deletingApplicationId, setDeletingApplicationId] = useState<string | null>(null);
  const [editingApplication, setEditingApplication] =
  useState<Application | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

const [savingApplication, setSavingApplication] = useState(false);

  const handleAddApplication = async (
    input: NewApplicationInput,
  ): Promise<{ id: string }> => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      throw new Error("Please log in before adding an application.");
    }

    try {
      const response = await axios.post("/api/jobs", input, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const saved = response.data.application;

      const newApplication: Application = {
        id: saved._id,
        company: saved.company,
        role: saved.role,
        initials: saved.company.slice(0, 1).toUpperCase(),
        color: "bg-violet-100 text-violet-700",
        status: saved.status,
        date: getDisplayDate(saved.applicationDate),
        type: saved.jobType || "Other",
        jobDescriptionText: saved.jobDescriptionText,
        applicationDateISO: getDateInputValue(saved.applicationDate)
          ? new Date(saved.applicationDate).toISOString()
          : "",
        interviewDateISO: getDateInputValue(saved.interviewDate),
        followUpDateISO: getDateInputValue(saved.followUpDate),
      };

      setApplications((current) => [newApplication, ...current]);

      return { id: saved._id };
    } catch (error) {
      console.error("Failed to create application:", error);

      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.error;

        throw new Error(
          typeof message === "string"
            ? message
            : "Could not save the application.",
        );
      }

      throw error;
    }
  };

  const handleDeleteApplication = async (application: Application) => {
  const confirmed = window.confirm(
    `Delete your application to ${application.company} for ${application.role}?\n\nThis will also delete its stored PDF documents. This action cannot be undone.`,
  );

  if (!confirmed) {
    setOpenDeleteMenuId(null);
    return;
  }

  const token = localStorage.getItem("accessToken");

  if (!token) {
    toast.error("Your session has expired. Please log in again.");
    return;
  }

  setDeletingApplicationId(application.id);
  setOpenDeleteMenuId(null);

  try {
    await axios.delete(`/api/jobs/${application.id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Remove the application from the dashboard.
    setApplications((previousApplications) =>
      previousApplications.filter(
        (item) => item.id !== application.id,
      ),
    );

    toast.success(`${application.company} application deleted.`);
  } catch (error: unknown) {
    console.error("Failed to delete application:", error);

    const message = axios.isAxiosError(error)
      ? error.response?.data?.message || "Failed to delete application."
      : "An unexpected error occurred.";

    toast.error(message);
  } finally {
    setDeletingApplicationId(null);
  }
};

const handleSaveApplication = async (
  event: React.FormEvent<HTMLFormElement>,
) => {
  event.preventDefault();

  if (!editingApplication) return;

  const token = localStorage.getItem("accessToken");

  if (!token) {
    toast.error("Your session has expired. Please log in again.");
    return;
  }

  const formData = new FormData(event.currentTarget);

  const payload = {
    company: String(formData.get("company") ?? "").trim(),
    role: String(formData.get("role") ?? "").trim(),
    status: String(formData.get("status") ?? ""),
    applicationDate: String(formData.get("applicationDate") ?? ""),
    interviewDate: String(formData.get("interviewDate") ?? ""),
    followUpDate: String(formData.get("followUpDate") ?? ""),
    jobType: String(formData.get("jobType") ?? "Other"),
    jobDescriptionText: String(
      formData.get("jobDescriptionText") ?? "",
    ).trim(),
  };

  if (!payload.company || !payload.role || !payload.applicationDate) {
    toast.error("Please fill in all required fields.");
    return;
  }

  setSavingApplication(true);

  try {
    await axios.patch(
      `/api/jobs/${editingApplication.id}`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    // Reload applications so the dashboard uses the latest server data.
    const response = await axios.get("/api/jobs", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const updatedApplications = response.data.applications;

    if (Array.isArray(updatedApplications)) {
      setApplications(updatedApplications.map(mapApiApplication));
    }

    setEditingApplication(null);
    toast.success("Application updated successfully.");
  } catch (error: unknown) {
    console.error("Failed to update application:", error);

    const message = axios.isAxiosError(error)
      ? error.response?.data?.message || "Failed to update application."
      : "An unexpected error occurred.";

    toast.error(message);
  } finally {
    setSavingApplication(false);
  }
};

  const statusCounts = applications.reduce(
    (counts, application) => {
      counts[application.status] += 1;
      return counts;
    },
    {
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    } as Record<JobStatus, number>,
  );

  const monthlyActivity = getMonthlyActivity(applications);

const maxMonthlyActivity = Math.max(
  1,
  ...monthlyActivity.map((month) =>
    Math.max(month.applied, month.interviews),
  ),
);

  const visibleApplications = applications.filter((application) =>
    `${application.company} ${application.role} ${application.status}`
      .toLowerCase()
      .includes(searchText.toLowerCase()),
  );
  const displayedApplications = showAllApplications
    ? visibleApplications
    : visibleApplications.slice(0, 5);
  const totalApplicationsValue = String(applications.length);
  const interviewCountValue = String(statusCounts.Interview);
  const offersReceivedValue = String(statusCounts.Offer);
  const awaitingResponseValue = String(
    statusCounts.Applied + statusCounts.Interview,
  );
  const interviewRate =
    applications.length === 0
      ? 0
      : Math.round((statusCounts.Interview / applications.length) * 100);

  useEffect(() => {
    async function fetchProfile() {
      const token = localStorage.getItem("accessToken");

      if (!token) {
        return;
      }

      try {
        const response = await axios.get("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setProfile(response.data.user ?? null);
      } catch (error) {
        console.error("Failed to load profile:", error);
      }
    }

    async function fetchApplications() {
      try {
        setApplicationsError("");

        const token = localStorage.getItem("accessToken");

        if (!token) {
          setApplicationsError("Please log in to view your applications.");
          return;
        }

        const response = await axios.get("/api/jobs", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const savedApplications = Array.isArray(response.data.applications)
          ? response.data.applications.map(mapApiApplication)
          : [];

        setApplications(savedApplications);
      } catch (error) {
        console.error("Failed to load applications:", error);

        if (axios.isAxiosError(error) && error.response?.status === 401) {
          setApplicationsError(
            "Your session has expired. Please log in again.",
          );
        } else {
          setApplicationsError("Could not load your applications.");
        }
      } finally {
        setLoadingApplications(false);
      }
    }

    void fetchProfile();
    void fetchApplications();
  }, []);
  return (
    <div className="min-h-screen bg-[#f7f8fb] text-slate-900">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        profile={profile}
      />
      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-7 xl:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu size={18} />
            </button>
            <div>
              <p className="text-[11px] font-medium text-slate-400">
                Workspace / <span className="text-slate-600">Dashboard</span>
              </p>
              <h1 className="mt-0.5 text-lg font-bold tracking-tight text-slate-950">
                Overview
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative hidden md:block">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search applications..."
                aria-label="Search applications"
                className="w-52 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-50"
              />
            </div>
            <button
              aria-label="Notifications"
              className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
            >
              <Bell size={17} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-500 ring-2 ring-white" />
            </button>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <button className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-[11px] font-bold text-violet-700">
                {profile ? getInitials(profile.fullName) : "U"}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-semibold text-slate-800">
                  {profile?.fullName || "User"}
                </span>
                <span className="block text-[10px] text-slate-400">
                  {profile?.isPro ? "Pro plan" : "Free plan"}
                </span>
              </span>
              <ChevronDown
                size={14}
                className="hidden text-slate-400 sm:block"
              />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 xl:px-10">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{" "}
                Your search is moving
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
                Good morning, {profile?.fullName?.split(" ")[0] || "there"}
                <span className="text-violet-600">.</span>
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Here’s what’s happening with your job search today.
              </p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-200"
            >
              <Plus size={17} /> Add application
            </button>
          </div>

          <div className="mb-6 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
            <FileText size={15} className="shrink-0" />
            <span>
              <strong className="font-semibold">Live updates:</strong> your
              totals and status counts refresh from the saved applications and uploaded documents.
            </span>
          </div>

          <section
            aria-label="Application summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4"
          >
            <MetricCard
              title="Total applications"
              value={totalApplicationsValue}
              note="Across all companies"
              icon={BriefcaseBusiness}
              iconTone="bg-violet-50 text-violet-700"
              direction="up"
            />
            <MetricCard
              title="Interviews"
              value={interviewCountValue}
              note="Active interview process"
              icon={CalendarDays}
              iconTone="bg-sky-50 text-sky-700"
              direction="up"
            />
            <MetricCard
              title="Offers received"
              value={offersReceivedValue}
              note="Current offer pipeline"
              icon={Check}
              iconTone="bg-emerald-50 text-emerald-700"
              trend={`${Math.max(0, statusCounts.Offer)} active`}
              direction="up"
            />
            <MetricCard
              title="Awaiting response"
              value={awaitingResponseValue}
              note="Follow-up may help"
              icon={Clock3}
              iconTone="bg-amber-50 text-amber-700"
              trend={`${statusCounts.Applied} new`}
              direction="down"
            />
          </section>
          <section className="mt-6 overflow-hidden rounded-2xl border border-violet-200 bg-white">
            <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="max-w-2xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                  <FileText size={14} />
                  Resume Studio
                </div>

                <h3 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                  One job, one tailored resume.
                </h3>

                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                  Upload your resume and job description to use AI-assisted resume
                  analysis and compare your experience against the role.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600">
                    Job description analysis
                  </span>
                  <span className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600">
                    Evidence-based tailoring
                  </span>
                  <span className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600">
                    Resume versions
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <Plus size={16} />
                  Add job & resume
                  <ArrowRight size={15} />
                </button>

                <p className="max-w-xs text-center text-xs leading-5 text-slate-400 lg:text-left">
                  AI-assisted resume analysis is available for uploaded documents.
                </p>
              </div>
            </div>
          </section>
          <section className="mt-6 grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.9fr)]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.025)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Application activity
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Applications and interviews over the last 6 months
                  </p>
                </div>
                <button className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                  Last 6 months <ChevronDown size={13} />
                </button>
              </div>
              <div className="mt-6 flex items-center gap-4">
                <div>
                  <p className="text-2xl font-bold tracking-tight text-slate-950">
                    {applications.length}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Applications submitted
                  </p>
                </div>
                <div className="h-9 w-px bg-slate-200" />
                <div>
                  <p className="flex items-center gap-1 text-lg font-bold text-slate-950">
                    {statusCounts.Interview}{" "}
                    <span className="flex items-center text-[11px] font-semibold text-emerald-600">
                      <ArrowUpRight size={13} /> {interviewRate}%
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Interviews secured
                  </p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-6 gap-3 border-b border-slate-100 pb-2 text-center text-[10px] text-slate-400">
                {monthlyActivity.map((month) => (
                  <span key={`${month.year}-${month.month}`}>
                    {month.month}
                  </span>
                ))}
              </div>
              <div
                className="grid h-[170px] grid-cols-6 gap-3 pt-4"
                aria-label="Bar chart showing applications and interviews from May to October"
              >
                {monthlyActivity.map((month) => (
                  <div
                    key={month.month}
                    className="flex h-full flex-col items-center justify-end"
                  >
                    <div className="flex h-full w-full items-end justify-center gap-1.5">
  <div
    title={`${month.applied} applications`}
    className="w-[30%] max-w-5 rounded-t-md bg-violet-500 transition"
    style={{
      height: `${
        (month.applied / maxMonthlyActivity) * 100
      }%`,
      minHeight: month.applied > 0 ? "3px" : "0",
    }}
  />

  <div
    title={`${month.interviews} applications currently in interview`}
    className="w-[30%] max-w-5 rounded-t-md bg-slate-300 transition"
    style={{
      height: `${
        (month.interviews / maxMonthlyActivity) * 100
      }%`,
      minHeight: month.interviews > 0 ? "3px" : "0",
    }}
  />
</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />{" "}
                  Applications
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />{" "}
                  Interviews
                </span>
                <span className="ml-auto inline-flex items-center gap-1 font-medium text-slate-600">
                  <TrendingUp size={13} /> Consistency compounds
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.025)] sm:p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Application pipeline
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    A snapshot of your current progress
                  </p>
                </div>
                <button
                  aria-label="Pipeline options"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>
              <div className="mt-7 flex items-center gap-5">
                <div
                  className="relative flex h-32 w-32 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: getPipelineGradient(statusCounts),
                  }}
                >
                  <div className="flex h-[92px] w-[92px] flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-2xl font-bold tracking-tight text-slate-950">
                      {applications.length}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Total jobs
                    </span>
                  </div>
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  <PipelineLegend
                    label="Applied"
                    value={String(statusCounts.Applied)}
                    color="bg-violet-500"
                  />
                  <PipelineLegend
                    label="Interview"
                    value={String(statusCounts.Interview)}
                    color="bg-sky-400"
                  />
                  <PipelineLegend
                    label="Offer"
                    value={String(statusCounts.Offer)}
                    color="bg-emerald-400"
                  />
                  <PipelineLegend
                    label="Rejected"
                    value={String(statusCounts.Rejected)}
                    color="bg-rose-400"
                  />
                </div>
              </div>
              <div className="mt-6 rounded-xl bg-slate-50 p-3.5">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 rounded-lg bg-white p-1.5 text-violet-600 shadow-sm">
                    <Target size={15} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Your interview rate is {interviewRate}%
                    </p>
                    <p className="mt-1 text-[11px] leading-4 text-slate-500">
                      Track follow-ups and tailor each application to improve
                      your response rate.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {loadingApplications && (
            <p className="px-6 py-8 text-center text-sm text-slate-500">
              Loading your applications...
            </p>
          )}

          {applicationsError && (
            <p
              role="alert"
              className="px-6 py-8 text-center text-sm text-rose-600"
            >
              {applicationsError}
            </p>
          )}
          <section className="mt-6 grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.9fr)]">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.025)]">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Recent applications
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Keep an eye on your latest opportunities
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 sm:inline-flex">
                    <Filter size={13} /> Filter
                  </button>
                  <button
                    onClick={() => setShowAllApplications(!showAllApplications)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900"
                  >
                    {showAllApplications ? "Show less" : "View all"}
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left">
                  <thead>
                    <tr className="border-y border-slate-100 bg-slate-50/70 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      <th className="px-6 py-3">Company / role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Applied on</th>
                      <th className="px-5 py-3">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedApplications.map((application) => (
                      <tr
                        key={application.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <Link
  href={`/dashboard/applications/${application.id}`}
  className="group block min-w-0"
>
  <span className="block truncate font-semibold text-slate-900 transition group-hover:text-violet-700">
    {application.company}
  </span>

  <span className="mt-1 block truncate text-xs text-slate-500">
    {application.role}
  </span>
</Link>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={application.status} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {application.type}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {application.date}
                        </td>
                        <td className="px-5 py-3.5">
  <div className="relative flex justify-end">
    
    <button
      type="button"
      aria-label={`More options for ${application.company}`}
      aria-expanded={openDeleteMenuId === application.id}
      disabled={deletingApplicationId === application.id}
      onClick={() =>
        setOpenDeleteMenuId((currentId) =>
          currentId === application.id ? null : application.id,
        )
      }
      className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
    >
      <MoreHorizontal size={16} />
    </button>

    {openDeleteMenuId === application.id && (
      <div className="absolute right-0 top-9 z-30 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
        <button
  type="button"
  onClick={() => {
    setEditingApplication(application);
    setOpenDeleteMenuId(null);
  }}
  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
>
  <FileText size={15} />
  Edit application
</button>
        <button
          type="button"
          disabled={deletingApplicationId === application.id}
          onClick={() => void handleDeleteApplication(application)}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 size={15} />
          {deletingApplicationId === application.id
            ? "Deleting..."
            : "Delete application"}
        </button>
      </div>
    )}
  </div>
</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {displayedApplications.length === 0 && (
                  <div className="px-6 py-10 text-center text-sm text-slate-500">
                    No applications match “{searchText}”.
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5">
                <p className="text-[11px] text-slate-400">
                  Showing {displayedApplications.length} of{" "}
                  {visibleApplications.length} applications
                </p>
                <button
                  onClick={() => setShowAllApplications(!showAllApplications)}
                  className="text-[11px] font-semibold text-slate-600 hover:text-violet-700"
                >
                  {showAllApplications ? "Show fewer" : "See all applications"}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.025)] sm:p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Upcoming schedule
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Important dates, all in one place
                  </p>
                </div>
                <button
                  aria-label="Open calendar"
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
                >
                  <CalendarDays size={15} />
                </button>
              </div>
              <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No upcoming interviews or events yet.
                </p>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">
                  Your calendar will populate once interview dates are saved to your account.
                </p>
              </div>
              <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
                Open calendar <ArrowRight size={14} />
              </button>
            </div>
          </section>

          <footer className="flex flex-col gap-2 py-7 text-[10px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © 2026 NextCall Pro · Built to make your job search more
              intentional.
            </p>
            <p className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Application data synced from your account
            </p>
          </footer>
        </main>
      </div>
      {showAddModal && (
        <AddApplicationModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddApplication}
        />
      )}
      {editingApplication && (
  <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4">
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-application-title"
      className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2
          id="edit-application-title"
          className="text-xl font-bold text-slate-950"
        >
          Edit application
        </h2>

        <button
          type="button"
          onClick={() => setEditingApplication(null)}
          aria-label="Close edit dialog"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSaveApplication} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            Company
          </span>
          <input
            name="company"
            defaultValue={editingApplication.company}
            required
            maxLength={150}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            Job title
          </span>
          <input
            name="role"
            defaultValue={editingApplication.role}
            required
            maxLength={150}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-violet-400"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            Status
          </span>
          <select
            name="status"
            defaultValue={editingApplication.status}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          >
            <option value="Applied">Applied</option>
            <option value="Interview">Interview</option>
            <option value="Offer">Offer</option>
            <option value="Rejected">Rejected</option>
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Application date
            </span>
            <input
              name="applicationDate"
              type="date"
              defaultValue={getDateInputValue(editingApplication.applicationDateISO)}
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Job type
            </span>
            <select
              name="jobType"
              defaultValue={editingApplication.type || "Other"}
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

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Interview date
            </span>
            <input
              name="interviewDate"
              type="date"
              defaultValue={getDateInputValue(editingApplication.interviewDateISO ?? null)}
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
              defaultValue={getDateInputValue(editingApplication.followUpDateISO ?? null)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            Job description
          </span>
          <textarea
            name="jobDescriptionText"
            defaultValue={editingApplication.jobDescriptionText ?? ""}
            maxLength={50000}
            rows={4}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
        </label>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setEditingApplication(null)}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={savingApplication}
            className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {savingApplication ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  </div>
)}
      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}

function MetricCard({
  title,
  value,
  note,
  icon: Icon,
  iconTone,
  trend,
  direction,
}: {
  title: string;
  value: string;
  note: string;
  icon: typeof BriefcaseBusiness;
  iconTone: string;
  trend?: string;
  direction: "up" | "down";
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.025)] transition hover:-translate-y-0.5 hover:shadow-sm">
      <div className="flex items-start justify-between">
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconTone}`}
        >
          <Icon size={19} strokeWidth={1.8} />
        </span>
        <button
          aria-label={`${title} options`}
          className="rounded-md p-1 text-slate-300 hover:bg-slate-100 hover:text-slate-500"
        >
          <MoreHorizontal size={17} />
        </button>
      </div>
      <p className="mt-5 text-xs font-medium text-slate-500">{title}</p>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
        <span className="text-[29px] font-bold leading-none tracking-tight text-slate-950">
          {value}
        </span>
        {trend && (
          <span
            className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${direction === "up" ? "text-emerald-600" : "text-amber-600"}`}
          >
            {direction === "up" ? (
              <ArrowUpRight size={12} />
            ) : (
              <ArrowDownRight size={12} />
            )}
            {trend}
          </span>
        )}
      </div>
      <p className="mt-2 text-[11px] text-slate-400">{note}</p>
    </article>
  );
}

function PipelineLegend({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-2 w-2 shrink-0 rounded-full ${color}`} />
      <span className="min-w-0 flex-1 truncate text-[11px] text-slate-500">
        {label}
      </span>
      <span className="text-xs font-semibold text-slate-800">{value}</span>
    </div>
  );
}
