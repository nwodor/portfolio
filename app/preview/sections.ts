import { Award, BookOpen, Folder, IdCard } from "lucide-react";

export const galleries = [
  { slug: "projects", label: "Projects", icon: Folder, message: "No projects yet." },
  { slug: "research", label: "Research", icon: BookOpen, message: "No research published yet." },
  { slug: "certificates", label: "Certificates", icon: Award, message: "No certificates yet." },
] as const;

export const sections = [
  { label: "Credentials", href: "/preview", icon: IdCard },
  ...galleries.map(({ slug, label, icon }) => ({ label, href: `/preview/${slug}`, icon })),
] as const;
