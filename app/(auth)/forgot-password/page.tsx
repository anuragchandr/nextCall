"use client";

import React from "react";
import axios from "axios";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = React.useState("");

  const resetPassword = async () => {
    if (!email) {
      setStatus("error");
      setMessage("Please enter your email address.");
      return;
    }

    try {
      const response = await axios.post("/api/auth/forgot-password", { email });
      setStatus("success");
      setMessage(
        response.data?.message ||
          "If that email exists, we sent reset instructions. Check your inbox."
      );
    } catch (error) {
      setStatus("error");
      if (axios.isAxiosError(error)) {
        setMessage(
          error.response?.data?.message ||
            "Unable to send password reset. Please try again."
        );
      } else {
        setMessage("Unable to send password reset. Please try again.");
      }
    }
  };

  return (
    <main className="min-h-screen bg-red-950 p-8 text-white flex flex-col items-center justify-center">
      <h1 className="text-3xl font-semibold">Forgot Password</h1>
      <p className="mt-2 text-slate-400">
        Enter your email address to reset your password.
      </p>
      <form>
        <div className="flex flex-col gap-1 mt-4">
          <label className="text-sm">Email</label>
          <input
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5"
            type="email"
            placeholder="enter email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            type="submit"
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            onClick={async (e) => {
              e.preventDefault();
              await resetPassword();
            }}
          >
            Reset Password
          </button>
          {message ? (
            <p
              className={`mt-3 text-sm ${
                status === "success" ? "text-green-300" : "text-rose-300"
              }`}
            >
              {message}
            </p>
          ) : null}
        </div>
      </form>
    </main>
  );
}
