// Page d'accueil publique : présente le service et mène à l'inscription / connexion.
import Image from "next/image";
import Link from "next/link";
import { Camera, ChartLineUp, MapTrifold } from "@phosphor-icons/react/dist/ssr";
import s from "./accueil.module.css";

const PIXELS = [
  { left: "72%", top: "18%", d: "0s" },
  { left: "78%", top: "26%", d: "0.3s" },
  { left: "66%", top: "30%", d: "0.6s" },
  { left: "20%", top: "64%", d: "0.9s" },
  { left: "26%", top: "72%", d: "1.2s" },
];

export default function Accueil() {
  return (
    <div className={s.page}>
      <header className={s.barre}>
        <Link href="/" aria-label="AGRI VISION">
          <Image src="/logo/logo-horizontal.png" alt="AGRI VISION" width={1225} height={300} priority />
        </Link>
        <nav className={s.barreLiens}>
          <Link href="/connexion" className={`btn btn-contour ${s.lienDiscret}`}>
            Se connecter
          </Link>
          <Link href="/inscription" className="btn">
            Créer un compte
          </Link>
        </nav>
      </header>

      <main>
        <section className={s.hero}>
          <div className={s.texte}>
            <h1 className={`titre ${s.grandTitre}`}>Une photo, un conseil</h1>
            <p className={`accroche ${s.grandeAccroche}`}>Surveillez, analysez, cultivez mieux</p>
            <p className={s.intro}>
              Photographiez une feuille de cacao, de manioc ou de tomate : AGRI VISION repère ce qui ne va pas en quelques
              secondes, garde l&apos;historique de chaque parcelle et vous aide à suivre son évolution.
            </p>
            <div className={s.cta}>
              <Link href="/inscription" className="btn">
                <Camera size={22} weight="bold" aria-hidden /> Commencer gratuitement
              </Link>
              <Link href="/connexion" className="btn btn-contour">
                J&apos;ai déjà un compte
              </Link>
            </div>
          </div>

          <div className={s.demo} aria-label="Démonstration : analyse d'une feuille de tomate" role="img">
            <Image src="/exemples/photo-tomate-tache.jpg" alt="" fill sizes="(min-width: 900px) 560px, 100vw" priority />
            <span className={`${s.coin} ${s.coin1}`} />
            <span className={`${s.coin} ${s.coin2}`} />
            <span className={`${s.coin} ${s.coin3}`} />
            <span className={`${s.coin} ${s.coin4}`} />
            <span className={s.scan} />
            {PIXELS.map((p, i) => (
              <span key={i} className={s.pixel} style={{ left: p.left, top: p.top, "--d": p.d } as React.CSSProperties} />
            ))}
            <span className={s.cercle} />
            <div className={s.bulle}>
              <div>
                <strong>Tache foliaire, mildiou possible</strong>
                <span>Tomate · confiance moyenne</span>
              </div>
              <span className={s.pastille}>À surveiller</span>
            </div>
          </div>
        </section>

        <section className={s.etapes}>
          <div className={s.etapesDedans}>
            <h2 className="titre">Comment ça marche</h2>
            <div className={s.grille}>
              {[
                { Icone: MapTrifold, t: "Vos parcelles", p: "Enregistrez votre exploitation et chaque parcelle avec sa culture." },
                { Icone: Camera, t: "Une photo", p: "Une feuille, de près, en pleine lumière. L'IA l'analyse en quelques secondes." },
                { Icone: ChartLineUp, t: "Le suivi", p: "Chaque analyse s'ajoute à l'historique : comparez les photos dans le temps." },
              ].map(({ Icone, t, p }) => (
                <div key={t} className={s.etape}>
                  <span className={s.etapeIcone}>
                    <Icone size={28} weight="bold" aria-hidden />
                  </span>
                  <h3>{t}</h3>
                  <p>{p}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={s.honnete}>
          <p className={`citation ${s.grandeCitation}`}>« Qui observe sa terre récolte mieux »</p>
          <p>
            AGRI VISION ne remplace pas un agronome : chaque résultat est une estimation. Quand la confiance est faible ou que
            l&apos;enjeu est important, l&apos;application vous conseille de faire vérifier par un spécialiste.
          </p>
        </section>
      </main>

      <footer className={s.pied}>
        <Image src="/logo/logo-horizontal-blanc.png" alt="AGRI VISION" width={1225} height={300} />
        <span>Plateforme d&apos;aide à la surveillance et au suivi des cultures · Côte d&apos;Ivoire</span>
        <Link href="/credits" style={{ color: "var(--vert-citron)", fontWeight: 700 }}>
          Crédits photos
        </Link>
      </footer>
    </div>
  );
}
