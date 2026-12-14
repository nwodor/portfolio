"use client";

import type { StoredFile } from "../blog-data";
import styles from "./FileField.module.css";

export default function FileField({
  id,
  files,
  onChange,
  stored = [],
  onRemoveStored,
}: {
  id: string;
  files: File[];
  onChange: (files: File[]) => void;
  stored?: StoredFile[];
  onRemoveStored?: (url: string) => void;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        Files
      </label>
      <input
        id={id}
        className={styles.input}
        type="file"
        multiple
        onChange={(event) => onChange(Array.from(event.target.files ?? []))}
      />
      {stored.length > 0 ? (
        <ul className={styles.names}>
          {stored.map((file) => (
            <li key={file.url}>
              {file.name}
              {onRemoveStored ? (
                <button className={styles.remove} type="button" onClick={() => onRemoveStored(file.url)}>
                  Remove
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {files.length > 0 ? (
        <ul className={styles.names}>
          {files.map((file) => (
            <li key={`${file.name}-${file.size}-${file.lastModified}`}>{file.name}</li>
          ))}
        </ul>
      ) : stored.length === 0 ? (
        <p className={styles.hint}>Any file type. Nothing is stored until you publish.</p>
      ) : null}
    </div>
  );
}
