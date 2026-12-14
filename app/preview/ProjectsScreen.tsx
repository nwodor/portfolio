"use client";

import { useEffect, useState } from "react";
import { getPublishedPosts, type Post } from "../blog-data";
import BlogComposer from "./BlogComposer";
import BlogSection from "./BlogSection";
import styles from "./Content.module.css";
import ProjectAdmin from "./ProjectAdmin";
import ProjectList from "./ProjectList";
import { loadProjects, type PortfolioProject } from "./project-data";

export default function ProjectsScreen({
  initialProjects,
  initialPosts,
}: {
  initialProjects: PortfolioProject[];
  initialPosts: Post[];
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [posts, setPosts] = useState(initialPosts);

  useEffect(() => {
    let ignore = false;

    void Promise.all([loadProjects(), getPublishedPosts()])
      .then(([nextProjects, nextPosts]) => {
        if (ignore) return;
        setProjects(nextProjects);
        setPosts(nextPosts);
      })
      .catch(() => {
        // Keep the projects already on screen if Firebase is unavailable.
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <article className={styles.gallery}>
      <section className={styles.projects} aria-labelledby="preview-projects">
        <h1 id="preview-projects">Projects</h1>
        <ProjectAdmin
          onPublished={(saved) => {
            setProjects((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
            void loadProjects().then((loaded) => {
              setProjects(loaded.some((item) => item.id === saved.id) ? loaded : [saved, ...loaded]);
            });
          }}
        />
        <ProjectList projects={projects} />
      </section>
      <BlogSection
        posts={posts}
        composer={
          <BlogComposer
            onPublished={() => {
              void getPublishedPosts().then(setPosts);
            }}
          />
        }
      />
    </article>
  );
}
