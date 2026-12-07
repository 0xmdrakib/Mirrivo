"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { brandIcon, currentGitHubUrl, repositoryUrl } from "@/lib/site";
import { SiteFooter } from "@/components/site-footer";
import { ThemeToggle } from "@/components/theme-toggle";

type Props = {
  user: {
    name: string;
    email: string;
    image?: string | null;
  };
  isAdmin: boolean;
  children: React.ReactNode;
};

export function AppShell({ user, isAdmin, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const showAvatar = Boolean(user.image) && !avatarFailed;

  async function signOut() {
    await authClient.signOut();
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <Link className="portal-brand" href="/" aria-label="Mirrivo home">
          <span className="portal-logo">
            <Image src={brandIcon} alt="Mirrivo" width={34} height={34} priority />
          </span>
          <span>
            <strong>Mirrivo</strong>
            <small>Access console</small>
          </span>
        </Link>

        <nav className="portal-nav" aria-label="Primary navigation">
          <Link className={pathname === "/dashboard" ? "active" : ""} href="/dashboard">
            <LayoutDashboard size={17} />
            Dashboard
          </Link>
          <Link href="/dashboard#license">
            <KeyRound size={17} />
            License
          </Link>
          <Link href="/dashboard#payments">
            <Activity size={17} />
            Payments
          </Link>
          {isAdmin ? (
            <Link className={pathname.startsWith("/admin") ? "active" : ""} href="/admin">
              <ShieldCheck size={17} />
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="portal-sidebar-foot">
          <a
            href={currentGitHubUrl(process.env.NEXT_PUBLIC_GITHUB_REPO || repositoryUrl)}
            target="_blank"
            rel="noreferrer"
          >
            Public source
            <ExternalLink size={14} />
          </a>
          <span>Official service</span>
        </div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar">
          <div>
            <span className="topbar-kicker">
              {pathname.startsWith("/admin") ? "Administration" : "Customer portal"}
            </span>
            <strong>{pathname.startsWith("/admin") ? "Operations" : "Your access"}</strong>
          </div>
          <div className="account-cluster">
            <ThemeToggle />
            {showAvatar && user.image ? (
              <Image
                className="account-avatar"
                src={user.image}
                alt={`${user.name} profile photo`}
                width={34}
                height={34}
                sizes="34px"
                referrerPolicy="no-referrer"
                unoptimized
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <span className="account-avatar fallback" aria-label={`${user.name} profile`}>
                {initials(user.name, user.email)}
              </span>
            )}
            <span className="account-copy">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
            <button className="icon-button" type="button" onClick={signOut} title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </header>
        <main className="portal-content">{children}</main>
        <SiteFooter />
      </div>
    </div>
  );
}

function initials(name: string, email: string) {
  const value = name.trim() || email.split("@")[0] || "User";

  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "U";
}
