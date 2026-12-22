"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/features/auth/actions";
import { SIGN_IN_PATH } from "@/features/auth/paths";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((part) => part.charAt(0).toUpperCase()).join("") || "?";
}

type UserMenuProps = { name: string; username: string | null; email: string | null };

export function UserMenu({ name, username, email }: UserMenuProps) {
  const router = useRouter();
  const [signingOut, startSignOut] = useTransition();

  function handleSignOut(event: Event) {
    // The menu stays open to show the sign-out under way; the next page replaces it.
    event.preventDefault();
    startSignOut(async () => {
      try {
        await signOut();
      } catch (error) {
        unstable_rethrow(error);
        toast.error("Could not sign out. Try again.");
      }
    });
  }

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        // Loads the sign-in page's code ahead, so it shows as soon as the sign-out answers.
        if (open) router.prefetch(SIGN_IN_PATH);
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="bg-accent hover:bg-accent/70 size-8 rounded-full"
          aria-label="Account menu"
        >
          <span className="text-xs font-medium">{getInitials(name)}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="flex flex-col">
          <span className="text-foreground truncate font-medium">{name}</span>
          {username && (
            <span className="text-muted-foreground truncate text-xs font-normal">@{username}</span>
          )}
          {email && (
            <span className="text-muted-foreground truncate text-xs font-normal">{email}</span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/app/settings">Settings</Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={signingOut} onSelect={handleSignOut}>
          {signingOut && <Loader2 aria-hidden className="animate-spin" />}
          {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
