"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function VerifyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = searchParams.get("token");
    const email = searchParams.get("email");

    if (token && email) {
      fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, email }),
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setMessage("Email verified! Redirecting to login...");
            setTimeout(() => router.replace("/register?mode=login"), 2000);
          } else {
            setMessage("Verification failed or expired.");
          }
        });
    }
  }, [searchParams, router]);

  return <p>{message}</p>;
}
