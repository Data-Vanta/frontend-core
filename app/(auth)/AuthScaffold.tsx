import styles from "./auth.module.css";
import UnicornEmbed from "@/components/UnicornEmbed";

export default function AuthScaffold({
  heroTitle,
  heroText,
  children,
}: {
  heroTitle: string;
  heroText: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.wrapper}>
      {/* Left hero */}
      <section className={styles.hero}>
        <div className={styles.bgEffect}>
          <UnicornEmbed />
        </div>
        <div className={styles.content}>
          <div className={styles.badge} />
          <h1 className={styles.title}>{heroTitle}</h1>
          <p className={styles.copy}>{heroText}</p>
        </div>
      </section>

      {/* Right column */}
      <section className={styles.formCol}>
        <div className={styles.formContainer}>{children}</div>
      </section>
    </div>
  );
}
