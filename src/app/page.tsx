import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CreatorStudio } from "@/components/CreatorStudio";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

export default async function HomePage() {
  // Second check behind the proxy: never render the studio without a valid session.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) redirect("/login");

  return <CreatorStudio />;
}
