import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import { CONTACT_PHONE, SITE_URL, TIKTOK_URL } from "@/lib/site";
import { whatsapp } from "@/lib/supabase";
import { PRIVACY_VERSION } from "@/lib/owner-inquiry.mjs";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description:
    "Política de privacidad y tratamiento de datos personales de Marielys Carvajal, para consultas de compra, venta y alquiler de inmuebles en Ecuador.",
  alternates: { canonical: `${SITE_URL}/privacidad` },
};

export default function PrivacyPage() {
  const contact = whatsapp(
    "Hola Marielys, quisiera realizar una consulta o ejercer mis derechos sobre mis datos personales.",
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
        <h1>Política de privacidad y tratamiento de datos personales</h1>
        <p className="privacy-updated">
          Última actualización: {PRIVACY_VERSION}.
        </p>
        <p>
          Esta política explica cómo se trata la información al visitar esta
          web, consultar un inmueble o solicitar a Marielys Carvajal que te
          ayude a vender o alquilar tu propiedad, conforme a la Ley Orgánica de
          Protección de Datos Personales del Ecuador y la normativa aplicable.
        </p>
        <section>
          <h2>1. Responsable del tratamiento</h2>
          <p>
            Marielys Carvajal — Bienes &amp; Raíces, con domicilio de atención
            en Portoviejo, Manabí, Ecuador, es la responsable de las consultas y
            gestiones descritas en esta política. El contacto para asuntos de
            privacidad y ejercicio de derechos es WhatsApp:{" "}
            <a href={contact ?? "#derechos"} target="_blank" rel="noreferrer">
              {CONTACT_PHONE}
            </a>
            . No se requiere un correo electrónico para utilizar el catálogo o
            solicitar atención.
          </p>
        </section>
        <section>
          <h2>2. Qué datos se utilizan y cómo se obtienen</h2>
          <p>
            Puedes consultar el catálogo sin registrarte. Si completas el
            formulario para vender o alquilar tu propiedad, proporcionas tu
            nombre, teléfono, tipo de operación, tipo de inmueble y ciudad o
            sector. De forma opcional puedes indicar habitaciones, precio
            estimado, superficie de terreno o construcción y características. En
            las conversaciones por WhatsApp también puedes facilitar el inmueble
            de interés, preferencias y datos para coordinar una visita.
          </p>
          <p>
            El formulario prepara el mensaje en tu navegador. No crea una
            cuenta, no publica tu propiedad y no guarda una solicitud en
            Supabase. Al pulsar «Enviar por WhatsApp», se abre ese servicio con
            el texto preparado; debes revisarlo y enviarlo allí para que
            Marielys reciba la solicitud. WhatsApp puede tratar la información
            del enlace al abrirlo, aunque todavía no hayas enviado el mensaje.
          </p>
          <p>
            Vercel y los demás proveedores técnicos pueden registrar datos
            necesarios para operar y proteger el servicio, como dirección IP,
            fecha de acceso, navegador y errores. El panel privado de la
            propietaria utiliza datos de autenticación y sesión.
          </p>
          <p>
            No solicitamos documentos de identidad, datos bancarios ni datos
            sensibles en el formulario. No incluyas información privada de
            terceros ni una dirección exacta si no es necesaria. El servicio
            está dirigido a personas mayores de edad; no se recaban
            intencionalmente datos de menores. Si se detectan, se revisará su
            eliminación o el tratamiento que corresponda legalmente.
          </p>
        </section>
        <section>
          <h2>3. Finalidades y base legal</h2>
          <p>
            Los datos se utilizan para responder consultas, conocer las
            características de la propiedad, orientar sobre su venta o alquiler,
            explicar condiciones, coordinar visitas y dar seguimiento a las
            gestiones que solicites. Completar el formulario no supone un
            contrato de intermediación ni una publicación automática.
          </p>
          <p>
            El tratamiento se basa en tu consentimiento y, cuando corresponda,
            en medidas precontractuales que solicites, la ejecución de una
            relación contractual o el cumplimiento de obligaciones legales. La
            información técnica necesaria se utiliza para prestar y proteger el
            servicio, sobre la base jurídica que corresponda a ese tratamiento.
          </p>
          <p>
            La casilla del formulario no está marcada por defecto y autoriza
            únicamente la atención de esa solicitud. No implica aceptar
            publicidad no solicitada ni usos ajenos a la gestión. Cualquier
            finalidad adicional que requiera consentimiento se consultará por
            separado.
          </p>
        </section>
        <section>
          <h2>4. Destinatarios, proveedores y servicios externos</h2>
          <p>
            No vendemos tus datos. Marielys y las personas que estén debidamente
            autorizadas para atender una gestión podrán tratar solo la
            información necesaria. Se utilizan proveedores tecnológicos como
            Vercel para alojamiento, Supabase para el catálogo, fotografías y
            autenticación de la propietaria, y WhatsApp para la comunicación que
            tú inicias. Las solicitudes del formulario no se almacenan en
            Supabase.
          </p>
          <p>
            Algunas imágenes ambientales se cargan desde Unsplash. Los enlaces a{" "}
            <a href={TIKTOK_URL} target="_blank" rel="noreferrer">
              TikTok
            </a>{" "}
            y WhatsApp llevan a servicios externos, sujetos a sus condiciones y
            políticas. Estos proveedores pueden tratar información fuera de
            Ecuador según su infraestructura. Se observarán las garantías y
            obligaciones aplicables a las transferencias internacionales.
            También podrá comunicarse información cuando exista una obligación
            legal o requerimiento válido de autoridad competente.
          </p>
        </section>
        <section>
          <h2>5. Cookies y almacenamiento del navegador</h2>
          <p>
            Actualmente esta web no incorpora Google Analytics, píxeles de Meta
            ni cookies opcionales de medición o publicidad. Por eso no se
            muestra un aviso para aceptar tecnologías publicitarias que no se
            utilizan. La sesión del panel privado puede conservarse en el
            almacenamiento local del navegador para mantener el acceso de la
            propietaria.
          </p>
          <p>
            Los campos del formulario se mantienen en la página mientras la
            utilizas; la web no los guarda en cookies ni en almacenamiento
            local. Tu navegador puede ofrecer autocompletar según su propia
            configuración. Los servicios externos que abras tienen sus propias
            prácticas. Si se añaden herramientas no necesarias que requieran
            consentimiento, se actualizará esta política y se solicitará antes
            de activarlas, con una forma de cambiar la decisión.
          </p>
        </section>
        <section>
          <h2>6. Plazo de conservación</h2>
          <p>
            Las consultas recibidas por WhatsApp se conservarán mientras sean
            necesarias para atender tu proceso de compra, venta, alquiler o
            asesoría y, cuando corresponda, durante los plazos exigidos por la
            ley o para atender responsabilidades y reclamaciones. Después se
            eliminarán o anonimizarán cuando proceda. Puedes solicitar la
            eliminación de datos que ya no sean necesarios, sin perjuicio de las
            obligaciones de conservación aplicables.
          </p>
          <p>
            La web no mantiene una base de datos de solicitudes del formulario.
            Los registros técnicos y copias de seguridad se rigen por la
            finalidad de seguridad y operación, los plazos aplicables y las
            condiciones de los proveedores.
          </p>
        </section>
        <section id="derechos">
          <h2>7. Tus derechos y cómo ejercerlos</h2>
          <p>
            Puedes solicitar información, acceso, rectificación y actualización,
            eliminación, oposición, portabilidad o suspensión del tratamiento,
            así como ejercer el derecho a no ser objeto de decisiones basadas
            únicamente en tratamientos automatizados, cuando corresponda. Esta
            web no realiza decisiones automatizadas sobre la aprobación de
            alquileres, ventas o financiamiento.
          </p>
          <p>
            Puedes retirar tu consentimiento en cualquier momento, sin afectar
            la licitud del tratamiento anterior. Escribe al WhatsApp{" "}
            {CONTACT_PHONE}, indica el derecho o consulta y los datos necesarios
            para localizar tu solicitud. Solo se solicitará una verificación de
            identidad proporcional cuando sea necesaria. La solicitud se
            atenderá dentro de los plazos legales. Si consideras que tus
            derechos no han sido atendidos, puedes acudir a la Superintendencia
            de Protección de Datos Personales del Ecuador.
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
          <h2>8. Seguridad y publicación de inmuebles</h2>
          <p>
            Se aplican medidas técnicas y organizativas razonables, como
            conexiones cifradas y acceso restringido al panel mediante la cuenta
            autorizada de la propietaria. Ningún sistema garantiza seguridad
            absoluta. No compartas contraseñas, documentos ni información
            confidencial por el formulario.
          </p>
          <p>
            Las fotografías de inmuebles se destinan a publicación y sus enlaces
            son públicos. Ocultar un anuncio no revoca por sí solo las
            direcciones de sus imágenes. No deben incluirse documentos, personas
            identificables sin autorización ni datos privados. Antes de publicar
            una propiedad recibida por consulta se revisará la información y la
            autorización correspondiente.
          </p>
        </section>
        <section>
          <h2>9. Cambios en esta política</h2>
          <p>
            Si cambian las funcionalidades, proveedores o finalidades del
            tratamiento, se publicará la nueva versión con su fecha. Los cambios
            que requieran una nueva autorización se informarán y gestionarán
            antes de aplicar ese tratamiento. Puedes consultar siempre la
            versión vigente en esta página.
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
