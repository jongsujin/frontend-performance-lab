import Link from "next/link";

export function LearningAction({ href, kind, title, description }: { href: string; kind: string; title: string; description?: string }) {
  return <Link className="learning-action" href={href}>
    <span className="learning-action-kind">{kind}</span>
    <strong>{title}<span aria-hidden="true"> →</span></strong>
    {description && <span className="learning-action-description">{description}</span>}
  </Link>;
}
