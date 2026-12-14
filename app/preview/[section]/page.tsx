import { notFound } from "next/navigation";
import { galleries } from "../sections";
import { listFolderCertificates } from "../certificate-files";
import CertificatesScreen from "../CertificatesScreen";
import { seedProjects } from "../project-data";
import ProjectsScreen from "../ProjectsScreen";
import ResearchScreen from "../ResearchScreen";

type PageProps = { params: Promise<{ section: string }> };

export const dynamic = "force-dynamic";
export const dynamicParams = false;

export function generateStaticParams() {
  return galleries.map(({ slug }) => ({ section: slug }));
}

async function getGallery({ params }: PageProps) {
  const { section } = await params;
  return galleries.find(({ slug }) => slug === section) ?? notFound();
}

export async function generateMetadata(props: PageProps) {
  const gallery = await getGallery(props);
  return { title: gallery.label };
}

export default async function GalleryPage(props: PageProps) {
  const gallery = await getGallery(props);
  if (gallery.slug === "projects") {
    return <ProjectsScreen initialProjects={seedProjects} initialPosts={[]} />;
  }

  if (gallery.slug === "research") {
    return <ResearchScreen />;
  }

  if (gallery.slug === "certificates") {
    return <CertificatesScreen folderCertificates={listFolderCertificates()} />;
  }

  return notFound();
}
