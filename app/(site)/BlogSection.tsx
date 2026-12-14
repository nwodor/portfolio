"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import type { Post } from "../blog-data";
import { getPostPreview, getPublicPostImageSrc } from "../blog-data";
import styles from "./BlogSection.module.css";

function excerpt(post: Post) {
  const text = getPostPreview(post);
  if (text.length <= 140) return text;
  const cut = text.slice(0, 140);
  const boundary = cut.lastIndexOf(" ");
  const shortened = (boundary > 100 ? cut.slice(0, boundary) : cut).trimEnd();
  return `${shortened}...`;
}

function PostImage({ src, alt }: { src: string; alt: string }) {
  if (src.startsWith("/") || src.startsWith("http://") || src.startsWith("https://")) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(min-width: 680px) 594px, 100vw"
        className={styles.image}
      />
    );
  }

  return <img src={src} alt={alt} className={styles.image} />;
}

export default function BlogSection({
  posts,
  composer,
  onEdit,
  onDelete,
}: {
  posts: Post[];
  composer?: ReactNode;
  onEdit?: (post: Post) => void;
  onDelete?: (post: Post) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  function toggle(id: string) {
    setOpenId((current) => (current === id ? null : id));
  }

  return (
    <section className={styles.section} aria-labelledby="preview-blogs">
      <h2 id="preview-blogs" className={styles.heading}>
        Blogs
      </h2>
      {composer ? <div className={styles.composer}>{composer}</div> : null}
      {posts.length === 0 ? (
        <p className={styles.empty}>No posts yet.</p>
      ) : (
        <ul className={styles.list}>
          {posts.map((post) => {
            const open = openId === post.id;
            const imageSrc = /meaningful work/i.test(post.title)
              ? "/preview/meaningful-work.jpg"
              : post.imageUrl?.trim()
                ? getPublicPostImageSrc(post.imageUrl)
                : "";

            return (
              <li key={post.id}>
                <article className={open ? styles.open : styles.post}>
                  <button
                    type="button"
                    className={styles.toggle}
                    aria-expanded={open}
                    onClick={() => toggle(post.id)}
                  >
                    {imageSrc ? (
                      <span className={styles.frame}>
                        <PostImage src={imageSrc} alt={post.title} />
                      </span>
                    ) : null}
                    <span className={styles.tag}>{post.tag || "Blog"}</span>
                    <time className={styles.date}>{post.date}</time>
                    <h3 className={styles.title}>{post.title}</h3>
                    {open ? null : <p className={styles.preview}>{excerpt(post)}</p>}
                    {post.files && post.files.length > 0 ? (
                      <span className={styles.preview}>
                        {post.files.map((file) => file.name).join(", ")}
                      </span>
                    ) : null}
                  </button>
                  {open ? (
                    <div className={styles.full} onClick={() => toggle(post.id)}>
                      {post.content}
                    </div>
                  ) : null}
                  {onEdit && onDelete ? (
                    <div className={styles.owner}>
                      <button className={styles.ownerButton} type="button" onClick={() => onEdit(post)}>
                        Edit
                      </button>
                      <button className={styles.ownerButton} type="button" onClick={() => onDelete(post)}>
                        Delete
                      </button>
                    </div>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
