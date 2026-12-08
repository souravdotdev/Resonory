"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@resonory/ui/button";
import { CreateItemSchema } from "@resonory/shared/schemas/items";
import { ApiError, createItem } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { DASHBOARD_PATH } from "@/lib/routes";
import { useSession } from "../session-gate";

/** The form's error toast. Each submit has its own, so a retry that fails at once still shows (see `tryFailure`). */
const saveFailure = tryFailure("save-failed");

/** Pasting a link to save. A problem with the link or the save is an error toast, not text in the form. */
export function SaveForm() {
  const router = useRouter();
  const { endSession } = useSession();
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);

  // The toast belongs to the form: it goes when the form does.
  useEffect(() => () => saveFailure.clear(), []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    saveFailure.begin();

    // Same contract the API validates with, so the form and server never disagree.
    const parsed = CreateItemSchema.safeParse({ url });
    if (!parsed.success) {
      saveFailure.fail(parsed.error.issues[0]?.message ?? "That link isn't valid");
      return;
    }

    setSaving(true);

    try {
      await createItem(parsed.data.url);
      setUrl("");
      router.push(DASHBOARD_PATH);
      router.refresh();
    } catch (err) {
      // The Session has ended: sign in again and come back here, rather than a form error.
      if (err instanceof ApiError && err.code === "unauthorized") {
        endSession();
        return;
      }
      saveFailure.fail(err instanceof Error ? err.message : "Something went wrong");
      setSaving(false);
      return;
    }

    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: "flex", gap: "0.5rem" }}>
      <input
        type="url"
        placeholder="Paste a link…"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        style={{ flex: 1, padding: "0.5rem" }}
      />
      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
