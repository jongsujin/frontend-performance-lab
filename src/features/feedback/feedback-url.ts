const formUrl = "https://docs.google.com/forms/d/e/1FAIpQLSfUUa6JACISHtZXovcqZ6Ub30Y0xsoajXl9T2Fi7E055h-qSw/viewform";

export function feedbackUrl(pathname: string): string {
  const path = pathname.split(/[?#]/, 1)[0];
  const safePath = path.startsWith("/") && !path.startsWith("//") && !path.includes("\\") ? path : "/";
  const url = new URL(formUrl);
  url.searchParams.set("usp", "pp_url");
  url.searchParams.set("entry.2090054890", `https://lab.fantajin.com${safePath}`);
  return url.toString();
}
