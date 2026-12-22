import { nextJsConfig } from "@resonory/eslint-config/next-js";

export default [
  // The vendored Stageshow kit and Limeplay are third-party source (see each NOTICE.md), not held to this app's lint rules.
  { ignores: ["**/components/stageshow/**", "**/components/limeplay/**"] },
  ...nextJsConfig,
];
