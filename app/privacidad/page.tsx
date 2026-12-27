import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import { CONTACT_PHONE, PRIVACY_EMAIL, SITE_URL } from "@/lib/site";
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
          venta o alquiler de un inmueble. El uso de tus datos en esta página se
          rige por la Ley Orgánica de Protección de Datos Personales del
          Ecuador, su reglamento y las disposiciones aplicables de la
          Superintendencia de Protección de Datos Personales. Aquí te explicamos
          cómo los cuidamos y qué puedes solicitar.
        </p>
        <section>
          <h2>1. Quién cuida tus datos</h2>
          <p>
            Marielys Carvajal — Bienes Raíces, en Portoviejo, Manabí, Ecuador,
            es la responsable de tu información. Para cualquier consulta sobre
            privacidad, escribe por WhatsApp al{" "}
            <a href={contact ?? "#derechos"} target="_blank" rel="noreferrer">
              {CONTACT_PHONE}
            </a>{" "}
            o al correo <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>.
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
          <p>
            Los campos marcados con * permiten atender tu solicitud; los demás
            son opcionales. Si los datos de contacto faltan o son incorrectos,
            puede que no podamos responderte. Puedes consultar el catálogo sin
            completar el formulario.
          </p>
        </section>
        <section>
          <h2>3. Para qué usamos tus datos</h2>
          <p>
            Para responder tus preguntas, orientarte sobre una propiedad,
            coordinar visitas y dar seguimiento a la gestión que solicites. Los
            usamos con tu autorización o cuando sean necesarios para preparar o
            cumplir un servicio solicitado por ti, o atender las obligaciones
            que nos correspondan.
          </p>
          <p>
            El formulario de inmuebles abre WhatsApp con un mensaje preparado:
            tú lo revisas y lo envías. No publica tu propiedad automáticamente
            ni guarda tu solicitud en esta página. Aceptar la política no
            significa aceptar publicidad.
          </p>
          <p>
            Si dejas una opinión, guardamos el nombre que indiques, tu
            valoración de 1 a 5 estrellas, el comentario y la fecha de registro.
            En el muro público mostramos solo tu nombre, estrellas y comentario,
            con tu autorización; la fecha no se muestra en las tarjetas. No
            pedimos correo ni teléfono para opinar. Esta información es visible
            para cualquier visitante y puede ser encontrada por buscadores;
            evita incluir información privada. Conservamos la opinión mientras
            siga publicada o hasta que solicites su retirada. Puedes pedir su
            eliminación o retirar tu autorización escribiendo a Marielys. La
            administradora puede eliminar opiniones, pero no modificar sus
            textos ni valoraciones.
          </p>
        </section>
        <section>
          <h2>4. Con quién se comparte la información</h2>
          <p>
            No vendemos tus datos. Solo se comparte la información necesaria
            para atender tu solicitud, mantener la página y facilitar la
            comunicación, además de atender requerimientos de las autoridades
            cuando corresponda. Algunos servicios pueden procesar información
            fuera de Ecuador. Estas comunicaciones deben mantener la protección
            de tus datos y respetar tus derechos.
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
            funcionamiento y el acceso privado. El panel puede recordar los
            intentos de acceso y la fecha de la copia de seguridad confirmada en
            ese navegador, sin guardar la contraseña. Si se añaden funciones
            opcionales que requieran tu permiso, se te informará antes de
            activarlas y podrás cambiar tu decisión.
          </p>
        </section>
        <section>
          <h2>6. Durante cuánto tiempo conservamos tus datos</h2>
          <p>
            Mientras sean necesarios para atender tu consulta o gestión. Si
            existe una obligación de conservarlos durante más tiempo, se
            mantendrán únicamente para ese fin. Después se eliminarán o se
            quitará la información que permita identificarte.
          </p>
        </section>
        <section id="derechos">
          <h2>7. Tus derechos</h2>
          <p>
            Puedes conocer qué datos tenemos, pedir una copia, corregirlos,
            actualizarlos o solicitar su eliminación. También puedes oponerte a
            su uso, pedir que se suspenda, solicitar tus datos para llevarlos a
            otro servicio o retirar tu autorización, según corresponda.
            Retirarla no cambia el uso autorizado que ya se haya realizado. No
            tomamos decisiones sobre ti basadas únicamente en procesos
            automáticos.
          </p>
          <p>
            Escribe al WhatsApp {CONTACT_PHONE} o al correo{" "}
            <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a> y cuéntanos
            qué necesitas. Tu solicitud es gratuita y se atenderá dentro del
            plazo previsto para cada derecho. Solo se pedirá verificar tu
            identidad cuando sea necesario. El contacto directo con Marielys no
            limita tu derecho a presentar una reclamación mediante el{" "}
            <a
              href="https://servicios.spdp.gob.ec/solicitud"
              target="_blank"
              rel="noreferrer"
            >
              formulario oficial de la autoridad de protección de datos
            </a>
            .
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
        <span>Marielys Carvajal · Bienes Raíces</span>
        <Link href="/">Volver al inicio</Link>
      </footer>
    </>
  );
}
