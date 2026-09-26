"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ToastContainer, toast } from "react-toastify";
import axios from "axios";

const LoginForm: React.FC = () => {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const [message, setMessage] = React.useState("");
  const [processing, setIsprocessing] = React.useState(false);

  async function login() {
    try {
      setMessage("");
      email.trim();
      password.trim();
      if (!email || !password) {
        setMessage("Please fill in all fields.");
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim().toLowerCase())) {
        setMessage("Please enter a valid email address.");
        return;
      }
      const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
      if (!passwordRegex.test(password.trim())) {
        setMessage(
          "Password must be at least 8 characters and contain letters and numbers.",
        );
        return;
      }
      setIsprocessing(true);

      const res = await axios.post("/api/auth/login", { email, password });

      const { accessToken, user } = res.data;

      // 1. Save the Access Token & User Info
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("user", JSON.stringify(user));

      console.log(res.data);
      router.push("/dashboard");
    } catch (error: unknown) {
      
      if (axios.isAxiosError(error)) {
        if (error.response) {
          const status = error.response.status;
          const data = error.response.data;

          switch (status) {
            case 401:
              toast.error("Invalid credentials. Please try again.");
              break;
            case 403:
              toast.error("Your account is not verified. Check your email.");
              break;
            case 404:
              toast.error("User not found. Please sign up.");
              break;
            case 500:
              toast.error("Server error. Please try again later.");
              break;
            default:
              toast.error(data.error || "Unexpected error occurred.");
          }

          console.error("Backend error:", status, data);
        } else if (error.request) {
          // No response received
          toast.error("Network error. Please check your connection.");
        } else {
          toast.error("Unexpected error: " + error.message);
        }
      } else {
        toast.error("Something went wrong.");
        console.error(error);
      }
    } finally {
      setIsprocessing(false);
    }
  }

  return (
    <div>
      <div className="mb-4">
        <p className="text-sm text-slate-400">Login</p>

        <h2 className="mt-0.5 text-3xl font-bold">Welcome back</h2>

        <p className="mt-0.5 text-sm text-slate-400">
          Login to manage your applications
        </p>
      </div>
      <form className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <label className="text-sm">Email</label>

          <input
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5"
            type="email"
            placeholder="example@email.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm">Password</label>

          <input
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5"
            type="password"
            placeholder="password"
            onChange={(e) => setPassword(e.target.value)}
          />
          <Link
            href="/forgot-password"
            className="self-end text-sm text-red-400 hover:text-red-300"
          >
            Forgot Password?
          </Link>
        </div>

        <button
          type="button"
          className="mt-1 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-2.5 font-medium shadow-lg shadow-blue-500/30 transition-all duration-300 hover:shadow-blue-500/60"
          onClick={(event) => {
            event.preventDefault();
            void login();
          }}
        >
          {processing ? "processing" : "Sign In"}
        </button>
        {message && <p className="mt-2 text-sm text-red-400">{message}</p>}
      </form>
      <ToastContainer />
    </div>
  );
};
export default LoginForm;
