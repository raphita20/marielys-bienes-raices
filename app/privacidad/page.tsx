import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import { CONTACT_PHONE, SITE_URL } from "@/lib/site";
import { whatsapp } from "@/lib/supabase";
import { PRIVACY_VERSION } from "@/lib/owner-inquiry.mjs";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description:
    "Conoce cómo Marielys Carvajal utiliza y protege tus datos al atender consultas de compra, venta o alquiler de inmuebles.",
  alternates: { canonical: `${SITE_URL}/privacidad` },
};

export default function PrivacyPage() {
  const contact = whatsapp(
    "Hola Marielys, quisiera consultar sobre el uso de mis datos personales.",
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
        <span className="eyebrow">TU PRIVACIDAD</span>
        <h1>Política de privacidad y tratamiento de datos personales</h1>
        <p className="privacy-updated">
          Última actualización: {PRIVACY_VERSION}.
        </p>
        <p>
          Tu información se utiliza para atenderte y acompañarte en la compra,
          venta o alquiler de un inmueble. Aquí te explicamos cómo la cuidamos y
          qué puedes solicitar, de acuerdo con la Ley Orgánica de Protección de
          Datos Personales del Ecuador.
        </p>
        <section>
          <h2>1. Quién cuida tus datos</h2>
          <p>
            Marielys Carvajal — Bienes &amp; Raíces, en Portoviejo, Manabí,
            Ecuador, es la responsable de tu información. Para cualquier
            consulta sobre privacidad, escribe por WhatsApp al{" "}
            <a href={contact ?? "#derechos"} target="_blank" rel="noreferrer">
              {CONTACT_PHONE}
            </a>
            .
          </p>
        </section>
        <section>
          <h2>2. Qué información recibimos</h2>
          <p>
            Tu nombre, teléfono y los datos que compartas sobre el inmueble o la
            gestión que necesitas. Puedes visitar el catálogo sin registrarte.
            También puede recogerse información básica de navegación para
            mantener la página funcionando y protegerla.
          </p>
          <p>
            No solicitamos datos bancarios, documentos de identidad ni
            información sensible en el formulario. El servicio está dirigido a
            personas mayores de edad.
          </p>
        </section>
        <section>
          <h2>3. Para qué usamos tus datos</h2>
          <p>
            Para responder tus preguntas, orientarte sobre una propiedad,
            coordinar visitas y dar seguimiento a la gestión que solicites. Los
            usamos con tu autorización o cuando sean necesarios para preparar o
            cumplir un servicio solicitado por ti, o una obligación legal.
          </p>
          <p>
            El formulario abre WhatsApp con un mensaje preparado: tú lo revisas
            y lo envías. No publica tu propiedad automáticamente ni guarda tu
            solicitud en esta página. Aceptar la política no significa aceptar
            publicidad.
          </p>
        </section>
        <section>
          <h2>4. Con quién se comparte la información</h2>
          <p>
            No vendemos tus datos. Solo se comparte la información necesaria
            para atender tu solicitud, mantener la página y facilitar la
            comunicación, o cuando lo exija la ley. Algunos servicios pueden
            procesar información fuera de Ecuador, sujetos a las garantías
            legales aplicables.
          </p>
          <p>
            Si abres un servicio externo, como WhatsApp, también se aplicará su
            propia política de privacidad.
          </p>
        </section>
        <section>
          <h2>5. Cookies y navegación</h2>
          <p>
            No utilizamos cookies publicitarias ni herramientas opcionales de
            seguimiento. Solo se utiliza el almacenamiento necesario para el
            funcionamiento y el acceso privado. Si se añaden funciones
            opcionales que requieran tu permiso, se te informará antes de
            activarlas y podrás cambiar tu decisión.
          </p>
        </section>
        <section>
          <h2>6. Durante cuánto tiempo conservamos tus datos</h2>
          <p>
            Mientras sean necesarios para atender tu consulta o gestión y
            durante el tiempo que exija la ley. Después se eliminarán o se
            quitará la información que permita identificarte, cuando
            corresponda.
          </p>
        </section>
        <section id="derechos">
          <h2>7. Tus derechos</h2>
          <p>
            Puedes conocer qué datos tenemos, pedir una copia, corregirlos,
            actualizarlos o solicitar su eliminación. También puedes oponerte a
            su uso, pedir que se suspenda, solicitar su portabilidad o retirar
            tu autorización, según corresponda. Retirarla no afecta el uso
            legítimo realizado anteriormente.
          </p>
          <p>
            Escribe al WhatsApp {CONTACT_PHONE} y cuéntanos qué necesitas. Tu
            solicitud se atenderá dentro de los plazos legales; solo se pedirá
            verificar tu identidad cuando sea necesario. Si consideras que tus
            derechos no fueron atendidos, puedes acudir a la Superintendencia de
            Protección de Datos Personales del Ecuador.
          </p>
          {contact && (
            <a
              className="button"
              href={contact}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={18} /> Consultar sobre mis datos
            </a>
          )}
        </section>
        <section>
          <h2>8. Cómo protegemos tu información</h2>
          <p>
            Aplicamos medidas de seguridad y limitamos el acceso a tu
            información a quienes la necesiten para atenderte. Ningún medio es
            completamente infalible. Evita enviar documentos, contraseñas o
            información confidencial en una consulta inicial.
          </p>
          <p>
            Las fotos y los datos de los anuncios están destinados al público.
            Antes de publicar tu propiedad se revisará contigo la información y
            la autorización correspondiente.
          </p>
        </section>
        <section>
          <h2>9. Cambios en esta política</h2>
          <p>
            Si cambia la forma en que usamos tus datos, actualizaremos esta
            página y su fecha. Cuando haga falta una nueva autorización, te la
            solicitaremos.
          </p>
        </section>
      </main>
      <footer className="container footer-bottom">
        <span>Marielys Carvajal · Bienes &amp; Raíces</span>
        <Link href="/">Volver al inicio</Link>
      </footer>
    </>
  );
}
