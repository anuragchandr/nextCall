"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function VerifyPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("Verifying your email...");

  const token = searchParams.get("token");
  const email = searchParams.get("email");

  useEffect(() => {
    if (!token || !email) {
      return;
    }

    fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setMessage("Email verified! Redirecting to login...");
          setTimeout(() => router.replace("/register?mode=login"), 2000);
        } else {
          setMessage("Verification failed or expired.");
        }
      })
      .catch(() => {
        setMessage("Verification failed. Please try again or request a new email.");
      });
  }, [token, email, router]);

  if (!token || !email) {
    return <p>Missing verification details. Please check your email link.</p>;
  }

  return <p>{message}</p>;
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<p>Verifying your email...</p>}>
      <VerifyPageContent />
    </Suspense>
  );
}
