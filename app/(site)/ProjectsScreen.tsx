"use client";

import { useEffect, useState } from "react";
import { getPublishedPosts, removeLibraryEntry, type Post } from "../blog-data";
import BlogComposer from "./BlogComposer";
import BlogSection from "./BlogSection";
import styles from "./Content.module.css";
import ProjectAdmin from "./ProjectAdmin";
import ProjectList from "./ProjectList";
import { deleteProject, loadProjects, type PortfolioProject } from "./project-data";
import { useAdminAuth } from "./useAdminAuth";

export default function ProjectsScreen({
  initialProjects,
  initialPosts,
}: {
  initialProjects: PortfolioProject[];
  initialPosts: Post[];
}) {
  const { user } = useAdminAuth();
  const [projects, setProjects] = useState(initialProjects);
  const [posts, setPosts] = useState(initialPosts);
  const [editing, setEditing] = useState<PortfolioProject | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);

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
  }, [user]);

  return (
    <article className={styles.gallery}>
      <section className={styles.projects} aria-labelledby="preview-projects">
        <h1 id="preview-projects">Projects</h1>
        <ProjectAdmin
          editing={editing}
          onCancelEdit={() => setEditing(null)}
          onPublished={(saved) => {
            setEditing(null);
            setProjects((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
            void loadProjects().then((loaded) => {
              setProjects(loaded.some((item) => item.id === saved.id) ? loaded : [saved, ...loaded]);
            });
          }}
        />
        <ProjectList
          projects={projects}
          onEdit={
            user
              ? (project) => {
                  setEditing(project);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              : undefined
          }
          onDelete={
            user
              ? (project) => {
                  if (!window.confirm(`Delete “${project.title}”? This removes it from the site.`)) return;
                  void deleteProject(project.id)
                    .then(() => {
                      setProjects((current) => current.filter((item) => item.id !== project.id));
                      setEditing((current) => (current?.id === project.id ? null : current));
                    })
                    .catch(() => {
                      window.alert("Unable to delete that project. Stay signed in and try again.");
                    });
                }
              : undefined
          }
        />
      </section>
      <BlogSection
        posts={posts}
        onEdit={user ? (post) => setEditingPost(post) : undefined}
        onDelete={
          user
            ? (post) => {
                if (!window.confirm(`Delete “${post.title}”? This removes it from the site.`)) return;
                void removeLibraryEntry(post.id)
                  .then(() => {
                    setPosts((current) => current.filter((item) => item.id !== post.id));
                    setEditingPost((current) => (current?.id === post.id ? null : current));
                  })
                  .catch(() => {
                    window.alert("Unable to delete that blog. Stay signed in and try again.");
                  });
              }
            : undefined
        }
        composer={
          <BlogComposer
            editing={editingPost}
            onCancelEdit={() => setEditingPost(null)}
            onPublished={() => {
              setEditingPost(null);
              void getPublishedPosts().then(setPosts);
            }}
          />
        }
      />
    </article>
  );
}
