import type { Metadata } from 'next';
import { PageShell } from '@/components/Layout';
import { HEAD_CUENTA } from '@/lib/heads';

export const metadata: Metadata = { title: 'Aviso de privacidad' };

// Basado en el aviso del HACK(ME)THON 2.0 (undefinedclub.org/hackmethon/privacidad.html), ampliado a todo el sitio.
// ⚠ Que lo revise alguien con conocimiento legal, sobre todo el responsable y el domicilio.
const RESPONSABLE = 'Startup Chihuahua y Undefined';
const DOMICILIO = 'Chihuahua, Chihuahua, México';
const CORREO = 'contacto@undefinedclub.org';
const ACTUALIZADO = '1 de diciembre de 2026';

const S = ({ n, t, children }: { n: string; t: string; children: React.ReactNode }) => (
  <section className="aviso-sec"><h2><span className="mono">{n}</span> · {t}</h2>{children}</section>
);

export default function Page() {
  return (
    <PageShell head={{ ...HEAD_CUENTA, num: 'ANEXO', title: 'Aviso de privacidad' }} bajada="Tus datos se quedan con nosotros.">
      <article className="card card--light form prose aviso">
        <p><strong>No vendemos, rentamos, prestamos, transferimos ni compartimos tus datos personales con terceros.</strong> Los usamos solo para organizar los eventos de Undefined y nadie fuera del equipo organizador tiene acceso a ellos.</p>
        <S n="01" t="Quién es responsable">
          <p>{RESPONSABLE}, con domicilio en {DOMICILIO}, es responsable del uso y la protección de los datos que nos das al crear tu cuenta y registrarte a eventos, conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares.</p>
        </S>
        <S n="02" t="Qué datos pedimos">
          <p>De cada persona que crea una cuenta o se registra a un evento:</p>
          <ul>
            <li>Nombre completo, usuario y, si lo das, tu usuario de GitHub, ciudad y una bio corta (estos últimos son públicos en tu perfil).</li>
            <li>Correo electrónico y teléfono.</li>
            <li>CURP, fecha de nacimiento y género.</li>
            <li>Código postal.</li>
            <li>Si estudias o trabajas y, en su caso, escuela, carrera y semestre o periodo.</li>
            <li>Tu equipo en cada evento y, si eres menor de edad, la confirmación de que tu madre, padre o tutor autoriza tu participación.</li>
            <li>Cuándo aceptaste este aviso y, en cada evento, la responsiva.</li>
          </ul>
          <p>No pedimos datos sensibles (salud, religión, origen étnico, preferencias, datos financieros, etc.).</p>
        </S>
        <S n="03" t="Para qué los usamos">
          <ul>
            <li>Registrarte y confirmar que eres quien dices ser y que no te inscribiste dos veces (para eso es la CURP).</li>
            <li>Formar los equipos: juntar a quienes vienen juntos y acomodar a quien no tiene equipo.</li>
            <li>Darte acceso a la sede, registrar tu asistencia y emitir tus constancias.</li>
            <li>Escribirte sobre los eventos: confirmación, cambios, horarios e instrucciones.</li>
            <li>Saber si hay menores de edad, para pedir la autorización de su madre, padre o tutor.</li>
            <li>Estadística sin nombres (cuántas personas vinieron, por género, rango de edad, escuela, carrera y zona según el código postal), para mejorar los siguientes eventos y para reportes agregados.</li>
          </ul>
          <p>No los usamos para publicidad de terceros ni para nada que no tenga que ver con los eventos. No publicamos tu CURP, tu teléfono ni tu correo.</p>
        </S>
        <S n="04" t="Con quién los compartimos">
          <p><strong>Con nadie.</strong> Tus datos no se comparten con patrocinadores, empresas, escuelas ni ninguna otra organización. Para guardarlos usamos servicios de alojamiento y base de datos que los procesan solo por cuenta nuestra y bajo nuestras instrucciones; no pueden usarlos para nada más. La única excepción es que una autoridad competente nos los requiera conforme a la ley.</p>
        </S>
        <S n="05" t="Cuánto tiempo los guardamos">
          <p>Mientras tengas tu cuenta, o lo necesario para organizar cada evento y atender lo que surja después. Si borras tu cuenta, borramos tus datos personales, salvo los datos sin nombres que sirven para estadística.</p>
        </S>
        <S n="06" t="Tus derechos (ARCO)">
          <p>Puedes pedirnos en cualquier momento <strong>ver</strong> tus datos, <strong>corregirlos</strong>, <strong>borrarlos</strong> u <strong>oponerte</strong> a algún uso, y también retirar tu consentimiento. Escríbenos a <a href={`mailto:${CORREO}`}>{CORREO}</a> desde el correo de tu cuenta, diciendo qué quieres hacer. Te respondemos en un máximo de 20 días hábiles. Tus datos de perfil también los puedes corregir tú en <a href="/cuenta">tu cuenta</a>.</p>
        </S>
        <S n="07" t="Menores de edad">
          <p>Si eres menor de 18 años, al registrarte debes confirmar que tu madre, padre o tutor te autoriza. Podemos pedir esa autorización por escrito antes o el día del evento.</p>
        </S>
        <S n="08" t="Cambios a este aviso">
          <p>Si cambiamos este aviso, lo publicamos en esta misma página con su nueva fecha. Si el cambio afecta cómo usamos tus datos, te avisamos por correo.</p>
        </S>
        <p className="mono muted">Última actualización: {ACTUALIZADO}</p>
      </article>
    </PageShell>
  );
}
