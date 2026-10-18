"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BackgroundPattern from "./components/background";

const features = [
  {
    title: "Track every application",
    description: "See where each opportunity stands without losing momentum.",
  },
  {
    title: "Stay interview-ready",
    description: "Keep notes, follow-ups, and deadlines in one calm workspace.",
  },
  {
    title: "Move faster",
    description:
      "Turn scattered tasks into a focused plan that feels effortless.",
  },
];

export default function Home() {
  useEffect(() => {
    toast.info(
      "We use cookies to improve your experience. Continue if you accept.",
      {
        position: "bottom-left",
        autoClose: 5000,
        hideProgressBar: true,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "dark",
      },
    );
  }, []);

  return (
    <main className="min-h-screen bg-[#121212] text-slate-50">
      <BackgroundPattern />
      <section className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-6 lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:py-10">
        <div className="max-w-2xl">
          <div className="mb-8 inline-flex items-center rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-sm font-medium text-amber-200">
            ✨ Your next opportunity starts here
          </div>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">
            <p className="inline text-yellow-400 font-black tracking-[0.15em] uppercase font-geist text-2xl sm:text-4xl lg:text-5xl drop-shadow-[0_0_20px_rgba(250,204,21,0.8)] drop-shadow-[0_0_40px_rgba(250,204,21,0.4)]">
              NextCall
            </p>
            <span className="ml-2 text-gray-200 font-normal">
              helps you land your next role with calm confidence.
            </span>
          </h1>

          <p className="mt-4 text-base leading-7 text-slate-300 sm:text-lg">
            Organize applications, interviews, follow-ups, and notes in one
            simple workspace built for focused job seekers.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              Join the app now
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-slate-700 bg-slate-500/70 px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
            >
              See how it works
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-6 text-sm text-slate-300">
            <div>
              <p className="text-xl font-semibold text-white">3x</p>
              <p>faster follow-up</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-white">100%</p>
              <p>clarity on your pipeline</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-white">24/7</p>
              <p>focus for your search</p>
            </div>
          </div>
        </div>

        <div className="w-full max-w-xl rounded-3xl border border-slate-800/60 bg-[#020204]/70 p-4">
          <div className="rounded-2xl border border-slate-800/40 bg-[#17181b] p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-400">
                  Application board
                </p>
                <p className="text-lg font-semibold text-white">
                  Your search, simplified
                </p>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-medium text-emerald-300">
                Live
              </span>
            </div>

            <div className="mt-5 space-y-2.5">
              {[
                ["Applied", "Senior Product Designer", "Today"],
                ["Interview", "Frontend Engineer", "Tomorrow"],
                ["Offer", "Growth Lead", "Next week"],
              ].map(([status, role, date]) => (
                <div
                  key={role}
                  className="flex items-center justify-between rounded-2xl border border-slate-800/40 bg-[#1b1f27] px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-white">{role}</p>
                    <p className="text-sm text-slate-400">{status}</p>
                  </div>
                  <span className="text-sm text-slate-400">{date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* <section className="mx-auto max-w-7xl px-6 pb-10 lg:px-10">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-2xl border border-slate-800 bg-[#1b1f27] p-5">
              <h2 className="text-lg font-semibold text-white">{feature.title}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-300">{feature.description}</p>
            </div>
          ))}
        </div>
      </section> */}

      <ToastContainer
        position="bottom-left"
        autoClose={5000}
        hideProgressBar
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
      />
    </main>
  );
}
