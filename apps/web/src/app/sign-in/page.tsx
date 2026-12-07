import type { Metadata } from "next";
import { SignInScreen } from "./sign-in-screen";

export const metadata: Metadata = { title: "Sign in to Resonory" };

export default function SignInPage() {
  return <SignInScreen />;
}
