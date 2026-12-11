import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Page introuvable", robots: { index: false } };

export default function Introuvable() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "48px 16px", textAlign: "center" }}>
      <div style={{ display: "grid", gap: 16, justifyItems: "center", maxWidth: 460 }}>
        <Image src="/logo/logo-icone.png" alt="" width={681} height={584} style={{ width: 110, height: "auto" }} />
        <h1 className="titre" style={{ fontSize: 44 }}>
          Page introuvable
        </h1>
        <p className="accroche">Cette parcelle n&apos;existe pas</p>
        <p style={{ margin: 0, color: "var(--gris)" }}>
          L&apos;adresse est peut-être incorrecte, ou l&apos;élément a été supprimé.
        </p>
        <Link href="/tableau-de-bord" className="btn">
          Retour à mon exploitation
        </Link>
      </div>
    </main>
  );
}
