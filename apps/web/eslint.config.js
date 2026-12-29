import { nextJsConfig } from "@resonory/eslint-config/next-js";

export default [
  // Limeplay is third-party source (see its NOTICE.md), not held to this app's lint rules.
  { ignores: ["**/components/limeplay/**"] },
  ...nextJsConfig,
];
