import type { IntakeCheck } from "./types";

const MAX_PATCH_BYTES = 64 * 1024;

export function inspectPatch(patch: string): IntakeCheck[] {
  const bytes = Buffer.byteLength(patch, "utf8");
  const hasDiffHeader = /^diff --git a\/.+ b\/.+$/m.test(patch);
  const hasFileHeaders = /^--- (?:a\/|\/dev\/null)/m.test(patch) && /^\+\+\+ (?:b\/|\/dev\/null)/m.test(patch);
  const hasTraversal = /^(?:diff --git )?a?\/?[^\n]*\.\.\//m.test(patch);
  const hasAbsolutePath = /^\+\+\+ \/(?!dev\/null)/m.test(patch);
  const isText = !patch.includes("\u0000");

  return [
    {
      id: "patch-size",
      label: "Patch is within the 64 KB intake limit",
      status: bytes > 0 && bytes <= MAX_PATCH_BYTES ? "passed" : "failed",
      detail: bytes === 0 ? "No patch content was supplied." : bytes > MAX_PATCH_BYTES ? `Patch is ${bytes} bytes; the limit is ${MAX_PATCH_BYTES}.` : `${bytes} bytes received.`
    },
    {
      id: "unified-diff",
      label: "Patch uses unified diff format",
      status: hasDiffHeader && hasFileHeaders ? "passed" : "failed",
      detail: hasDiffHeader && hasFileHeaders ? "Git diff and file headers detected." : "Expected diff --git, ---, and +++ headers."
    },
    {
      id: "safe-paths",
      label: "Patch does not contain unsafe file paths",
      status: !hasTraversal && !hasAbsolutePath ? "passed" : "failed",
      detail: hasTraversal || hasAbsolutePath ? "Absolute paths or parent-directory traversal were detected." : "No obvious absolute or traversal paths detected."
    },
    {
      id: "text-payload",
      label: "Patch is a text payload",
      status: isText ? "passed" : "failed",
      detail: isText ? "No NUL bytes detected." : "Binary payloads are not accepted by this intake endpoint."
    }
  ];
}
