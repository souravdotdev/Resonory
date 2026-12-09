"use client";

import { Picker } from "./picker";
import { CompactRowVariant } from "./variant-compact-row";
import { GuidedSetupVariant } from "./variant-guided-setup";
import { QuietCardVariant } from "./variant-quiet-card";

/**
 * Prototype round for the API key page in Settings (issue #295). Isolated: nothing outside this folder
 * imports from it, and it is deleted once a layout is chosen. Open /prototypes/api-key; flip with 1-3,
 * the arrow keys or `?v=`. `?seed=key` starts with a key; `?fail=load|create|revoke` fails that call once.
 */
const variants = [
  { name: "Quiet card", render: () => <QuietCardVariant /> },
  { name: "Guided setup", render: () => <GuidedSetupVariant /> },
  { name: "Compact row", render: () => <CompactRowVariant /> },
];

export default function ApiKeyPrototypePage() {
  return <Picker variants={variants} />;
}
