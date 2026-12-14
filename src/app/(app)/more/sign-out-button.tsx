"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    try {
      await authClient.signOut();
    } finally {
      window.location.href = "/sign-in";
    }
  }

  return (
    <Button type="button" variant="outline" className="w-full" disabled={pending} onClick={handleSignOut}>
      {pending ? "Signing out..." : "Sign out"}
    </Button>
  );
}
