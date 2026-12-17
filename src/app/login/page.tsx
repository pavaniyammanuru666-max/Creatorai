import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import {
  SESSION_COOKIE,
  safeRedirectPath,
  verifySessionToken,
} from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign in — CreatorAI",
  description: "Evaluator sign in for the CreatorAI creative studio.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = safeRedirectPath(rawNext);

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token)) redirect(next);

  return <LoginForm next={next} />;
}
