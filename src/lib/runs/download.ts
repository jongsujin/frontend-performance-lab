export function downloadText(text: string, filename: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const link = document.createElement("a");
  link.href = url; link.download = filename; document.body.append(link);
  try { link.click(); } catch (error) { URL.revokeObjectURL(url); throw error; }
  finally { link.remove(); }
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function recordFilename(runId: string, extension: "json" | "csv") {
  return `performance-lab-${runId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80)}.${extension}`;
}
