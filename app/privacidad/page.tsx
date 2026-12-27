import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import { CONTACT_PHONE, SITE_URL, TIKTOK_URL } from "@/lib/site";
import { whatsapp } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Aviso de privacidad",
  description:
    "Cómo se utiliza la información al visitar la web o contactar a Marielys Carvajal por un inmueble.",
  alternates: { canonical: `${SITE_URL}/privacidad` },
};
export default function PrivacyPage() {
  const privacyContact = whatsapp(
    "Hola Marielys, quisiera realizar una consulta sobre el tratamiento de mis datos personales.",
  );
  return (
    <>
      <header className="header public-page-header">
        <div className="container header-inner">
          <Brand />
          <Link href="/" className="text-link">
            <ArrowLeft size={17} /> Volver al inicio
          </Link>
        </div>
      </header>
      <main className="container privacy-page">
        <span className="eyebrow">INFORMACIÓN CLARA, TRATO CERCANO</span>
        <h1>Aviso de privacidad</h1>
        <p className="privacy-updated">
          Última actualización: 26 de diciembre de 2026.
        </p>
        <section>
          <h2>1. Quién atiende tus datos</h2>
          <p>
            Marielys Carvajal — Bienes y Raíces gestiona este sitio y las
            consultas sobre los inmuebles publicados. Para consultas de
            privacidad puedes escribir por WhatsApp al {CONTACT_PHONE}.
          </p>
        </section>
        <section>
          <h2>2. Información que se utiliza</h2>
          <p>
            Puedes consultar el catálogo sin registrarte. Si contactas a
            Marielys por WhatsApp, se tratarán los datos que compartas
            voluntariamente, como nombre, número de teléfono, inmueble de
            interés y preferencias de alquiler. No envíes documentos de
            identidad, datos bancarios ni información sensible en una consulta
            inicial.
          </p>
          <p>
            Los proveedores de alojamiento pueden registrar información técnica,
            como dirección IP, fecha de acceso, navegador y errores, para
            mantener el servicio y su seguridad. El acceso privado de
            administración utiliza credenciales y datos de sesión; no es un
            registro abierto a visitantes.
          </p>
        </section>
        <section>
          <h2>3. Para qué se utiliza</h2>
          <p>
            La información de las consultas se utiliza para responder, explicar
            condiciones del alquiler, coordinar visitas y atender solicitudes
            relacionadas. El uso necesario para estas gestiones se limita a tu
            consulta y a las obligaciones aplicables. Cualquier finalidad
            adicional, como comunicaciones promocionales no solicitadas,
            requerirá su propia justificación y, cuando corresponda, tu
            consentimiento.
          </p>
        </section>
        <section>
          <h2>4. Proveedores y enlaces externos</h2>
          <p>
            La web utiliza Vercel para el alojamiento y Supabase para el
            catálogo, sus fotografías y la autenticación de la propietaria.
            Dependiendo de su infraestructura, el tratamiento puede realizarse
            fuera de Ecuador. Algunas imágenes ambientales se cargan desde
            Unsplash, lo que genera una solicitud a ese proveedor.
          </p>
          <p>
            Al abrir WhatsApp o{" "}
            <a href={TIKTOK_URL} target="_blank" rel="noreferrer">
              TikTok
            </a>
            , pasarás a un servicio externo sujeto a sus propias condiciones y
            políticas. No incorporamos vídeos de TikTok ni herramientas
            publicitarias dentro de esta página.
          </p>
        </section>
        <section>
          <h2>5. Almacenamiento en tu dispositivo</h2>
          <p>
            La sesión del panel privado puede guardarse en el navegador mediante
            almacenamiento local para mantener el acceso de la propietaria.
            Actualmente no incorporamos herramientas opcionales de analítica ni
            publicidad. Si se añaden tecnologías no necesarias que requieran
            consentimiento, se informará antes de activarlas.
          </p>
        </section>
        <section>
          <h2>6. Conservación y seguridad</h2>
          <p>
            La información se conserva durante el tiempo necesario para
            gestionar las consultas y relaciones relacionadas, cumplir
            obligaciones aplicables o resolver incidencias. Se utilizan
            controles de acceso para la administración. Las fotos de inmuebles
            están destinadas a publicación y tienen enlaces públicos; no deben
            incluir documentos ni información privada de terceros.
          </p>
        </section>
        <section>
          <h2>7. Tus solicitudes</h2>
          <p>
            Puedes solicitar información sobre tus datos, acceso, rectificación,
            eliminación u otros derechos que correspondan según la normativa
            aplicable, escribiendo al contacto de privacidad. Podrá ser
            necesario verificar tu identidad de manera proporcional a la
            solicitud. También puedes pedir que no se te envíen futuras
            comunicaciones.
          </p>
          {privacyContact && (
            <a
              className="button"
              href={privacyContact}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={18} /> Consultar sobre mis datos
            </a>
          )}
        </section>
        <section>
          <h2>8. Cambios en este aviso</h2>
          <p>
            Cuando cambien las funcionalidades o las prácticas de tratamiento,
            se actualizará este aviso y su fecha. Puedes volver a esta página
            para consultar la versión vigente.
          </p>
        </section>
      </main>
      <footer className="container footer-bottom">
        <span>Marielys Carvajal · Bienes y Raíces</span>
        <Link href="/">Volver al inicio</Link>
      </footer>
    </>
  );
}
