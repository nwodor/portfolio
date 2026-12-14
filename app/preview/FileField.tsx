"use client";

import styles from "./FileField.module.css";

export default function FileField({
  id,
  files,
  onChange,
}: {
  id: string;
  files: File[];
  onChange: (files: File[]) => void;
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
      {files.length > 0 ? (
        <ul className={styles.names}>
          {files.map((file) => (
            <li key={`${file.name}-${file.size}-${file.lastModified}`}>{file.name}</li>
          ))}
        </ul>
      ) : (
        <p className={styles.hint}>Any file type. Nothing is stored until you publish.</p>
      )}
    </div>
  );
}
