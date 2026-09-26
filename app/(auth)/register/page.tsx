"use client";

import SignupForm from "../../components/signupform";
import BackgroundPattern from "../../components/background";

export default function Login() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center">
      <p className="absolute top-6 text-yellow-400 font-black tracking-[0.15em] uppercase font-geist text-2xl sm:text-4xl lg:text-5xl drop-shadow-[0_0_20px_rgba(250,204,21,0.8)] drop-shadow-[0_0_40px_rgba(250,204,21,0.4)]">
    NextCall
  </p>
      
      <BackgroundPattern />


      <div className="mt-2">
        <SignupForm />
      </div>
      
    </main>
  );
}
