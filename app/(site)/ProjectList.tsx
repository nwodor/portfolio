import { safeMediaUrl, safeNavigationUrl } from "../safe-url";
import type { PortfolioProject } from "./project-data";
import styles from "./Projects.module.css";

export default function ProjectList({
  projects,
  onEdit,
  onDelete,
}: {
  projects: PortfolioProject[];
  onEdit?: (project: PortfolioProject) => void;
  onDelete?: (project: PortfolioProject) => void;
}) {
  if (projects.length === 0) {
    return <p className={styles.empty}>No projects yet.</p>;
  }

  return (
    <ul className={styles.list}>
      {projects.map((project) => {
        const href = safeNavigationUrl(project.href);
        return (
          <li key={project.id} className={styles.item}>
            <article>
              <h2 className={styles.title}>{project.title}</h2>
              {project.status ? <p className={styles.status}>{project.status}</p> : null}
              <p className={styles.summary}>{project.summary}</p>
              {href ? (
                <a className={styles.link} href={href} target="_blank" rel="noopener noreferrer">
                  {href}
                </a>
              ) : null}
              {project.files.length > 0 ? (
                <ul className={styles.files}>
                  {project.files.map((file) => {
                    const fileUrl = safeMediaUrl(file.url);
                    if (!fileUrl) return null;
                    return (
                      <li key={fileUrl}>
                        <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                          {file.name}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              {onEdit && onDelete ? (
                <div className={styles.owner}>
                  <button className={styles.ownerButton} type="button" onClick={() => onEdit(project)}>
                    Edit
                  </button>
                  <button className={styles.ownerButton} type="button" onClick={() => onDelete(project)}>
                    Delete
                  </button>
                </div>
              ) : null}
            </article>
          </li>
        );
      })}
    </ul>
  );
}
