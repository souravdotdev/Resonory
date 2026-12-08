import { redirect } from "next/navigation";
import { DASHBOARD_PATH } from "@/lib/routes";

/** The root address has nothing of its own: the Library lives at the dashboard, so a visitor is sent there. */
export default function RootPage() {
  redirect(DASHBOARD_PATH);
}
