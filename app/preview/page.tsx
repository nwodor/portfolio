import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiGithub, SiX } from "react-icons/si";
import styles from "./Content.module.css";

export default function PreviewHome() {
  return (
    <article className={styles.home}>
      <h1 className={styles.name}>Success Nwodor-Joseph</h1>

      <section className={`${styles.row} ${styles.bioRow}`}>
        <h2 className={styles.about}>About</h2>
        <div className={styles.intro}>
          <p>
            Exploring the intersection of technology, finance, and entrepreneurship, with a keen
            interest in artificial intelligence, global financial markets, and strategic investment.
          </p>
          <p>
            Driven by curiosity and innovation, I’m passionate about building intelligent systems,
            solving complex real-world problems, and leveraging emerging technologies to create
            meaningful impact.
          </p>
        </div>
      </section>

      <section className={`${styles.row} ${styles.credentialRow}`}>
        <h2>Credentials</h2>
        <dl className={styles.credentials}>
          <dt>
            <strong>BSc in Information Technology</strong>
            <span>In progress</span>
          </dt>
          <dd>Concordia University of Edmonton</dd>
          <dt>
            <strong>Advanced Diploma in Software Engineering</strong>
          </dt>
          <dd>Aptech Computer Education</dd>
        </dl>
      </section>

      <section className={`${styles.row} ${styles.certificateRow}`}>
        <h2>Certificates</h2>
        <Link href="/preview/certificates" className={styles.certificates} tabIndex={0}>
          View certificates
          <ArrowUpRight aria-hidden="true" size="1em" strokeWidth={1.75} />
        </Link>
      </section>

      <section className={`${styles.row} ${styles.researchRow}`}>
        <h2>Research</h2>
        <Link href="/preview/research" className={styles.research} tabIndex={0}>
          View research
          <ArrowUpRight aria-hidden="true" size="1em" strokeWidth={1.75} />
        </Link>
      </section>

      <footer className={`${styles.row} ${styles.contactRow}`}>
        <h2>Reach me at</h2>
        <address className={styles.socials}>
          <a href="https://x.com/nwodor" aria-label="@nwodor on X" tabIndex={0}>
            <SiX aria-hidden="true" size="1.05em" />
            @nwodor
          </a>
          <a href="https://github.com/nwodor" aria-label="@nwodor on GitHub" tabIndex={0}>
            <SiGithub aria-hidden="true" size="1.19em" />
            @nwodor
          </a>
        </address>
      </footer>
    </article>
  );
}
