import type { PortfolioProject } from "./project-data";
import styles from "./Projects.module.css";

function linkHref(href: string | null | undefined) {
  const value = href?.trim() ?? "";
  return value.length > 0 ? value : null;
}

export default function ProjectList({ projects }: { projects: PortfolioProject[] }) {
  if (projects.length === 0) {
    return <p className={styles.empty}>No projects yet.</p>;
  }

  return (
    <ul className={styles.list}>
      {projects.map((project) => {
        const href = linkHref(project.href);
        return (
          <li key={project.id} className={styles.item}>
            <article>
              <h2 className={styles.title}>{project.title}</h2>
              <p className={styles.summary}>{project.summary}</p>
              {href ? (
                <a className={styles.link} href={href} target="_blank" rel="noopener noreferrer">
                  {href}
                </a>
              ) : null}
            </article>
          </li>
        );
      })}
    </ul>
  );
}
