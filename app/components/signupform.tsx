"use client";
import React from "react";
import Link from "next/link";
import axios from "axios";
import SocialLogin from "./socialLoginButtons";
import { ToastContainer, toast } from 'react-toastify';

const SignupForm: React.FC = () => {
  const [isSignupDisabled, setIsSignupDisabled] = React.useState(true);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");

  const [message, setMessage] = React.useState("");
  const [processing,setIsprocessing] = React.useState(false);


  const termsCheckHandler = (value: boolean) => {
    
    setIsSignupDisabled(value);
    console.log("isSignupDisabled", isSignupDisabled);
  };
  const signup = async () => {
    try {
      if (isSignupDisabled) {
        setMessage("Please agree to the Terms of Service.");
        return;
      }
      
      setMessage("");
      email.trim();
      password.trim();
      fullName.trim();
      if (!email || !password || !fullName) {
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
      const res = await axios.post("/api/auth/signup", {
        email,
        password,
        fullName,
      });
      toast("email sent\n verify to continue!")
      console.log(res.data);
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        console.error(error.response?.data ?? error.message);
      }
      return console.error(error);
    }finally{
      setIsprocessing(false);

    }
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="mb-3">
        <p className="text-sm text-slate-400">Register</p>
        <h2 className="mt-0.5 text-3xl font-bold">Create your Account</h2>
        <p className="mt-0.5 text-sm text-slate-400">
          Start tracking your next role.
        </p>
      </div>
      <form className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <input
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-2 py-1.5"
            type="text"
            placeholder="full name"
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm">Email</label>

          <input
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-2 py-1.5"
            type="email"
            placeholder="example@email.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm">Password</label>

          <input
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-2 py-1.5"
            placeholder="password"
            type="password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-1 text-sm text-slate-400">
          <input
            type="checkbox"
            className="h-3 w-4 rounded border-slate-600"
            onClick={(e) => {
              termsCheckHandler(!e.currentTarget.checked);
            }}
          />

          <span>
            I agree to the{" "}
            <Link href="/terms" className="text-blue-400 hover:underline">
              Terms of Service
            </Link>
          </span>
        </div>
        <button
          className="bg-gradient-to-r
            from-blue-600
            to-cyan-500
            shadow-lg
            shadow-blue-500/30
            hover:shadow-blue-500/60
            transition-all
            duration-300
            w-full rounded-xl bg-blue-600 py-2.5 font-medium"
          onClick={(e) => {
            e.preventDefault();
            // Handle registration logic here
            void signup();
          }}
        >
          {processing?"processing":"register"}
        </button>
        <div className="flex flex-col items-center">
          <div className="my-2 flex items-center">
            <div className="h-px flex-1 bg-slate-700" />
            <span className="px-2 text-sm text-slate-500">
              OR CONTINUE WITH
            </span>
            <div className="h-px flex-1 bg-slate-700" />
          </div>
          <SocialLogin />
          {message && <p className="mt-2 text-sm text-red-400">{message}</p>}
        </div>
        
      <ToastContainer />
      </form>
    </div>
  );
};
export default SignupForm;
