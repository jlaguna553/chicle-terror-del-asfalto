"use client";

import { ChicleAvatar } from "@/components/art/Brand";
import {
  CheckIcon,
  CloseIcon,
  HomeIcon,
  InstallIcon,
  PlayIcon,
  RotateIcon,
} from "@/components/art/Icons";

interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function PauseOverlay({
  onResume,
  onRestart,
  onExit,
}: PauseOverlayProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      data-testid="pause-overlay"
    >
      <div className="modal-card pause-card">
        <div className="pause-badge" aria-hidden="true">
          <ChicleAvatar className="h-full w-full" />
        </div>
        <span className="modal-kicker">RESPIRA, CHICLE</span>
        <h2 id="pause-title" className="modal-title">
          PAUSA
        </h2>
        <p className="modal-sub">
          El asfalto espera. Tu ronda sigue justo donde la dejaste.
        </p>
        <button
          type="button"
          className="btn-play btn-play-small modal-primary"
          data-testid="resume-button"
          onClick={onResume}
        >
          <span className="btn-play-icon" aria-hidden="true">
            <PlayIcon size={21} />
          </span>
          <span className="btn-play-text">SEGUIR JUGANDO</span>
        </button>
        <div className="pause-secondary">
          <button
            type="button"
            className="btn-ghost"
            data-testid="restart-button"
            onClick={onRestart}
          >
            <RotateIcon size={18} />
            <span>REINICIAR</span>
          </button>
          <button
            type="button"
            className="btn-ghost"
            data-testid="exit-button"
            onClick={onExit}
          >
            <HomeIcon size={18} />
            <span>SALIR</span>
          </button>
        </div>
        <p className="pause-note">
          Si sales ahora, no se guardan las recompensas de esta ronda.
        </p>
      </div>
    </div>
  );
}

interface HowToPlayProps {
  onClose: () => void;
}

export function HowToPlay({ onClose }: HowToPlayProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="howto-title"
      data-testid="howto-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-card howto-card">
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Cerrar instrucciones"
        >
          <CloseIcon size={19} />
        </button>
        <span className="modal-kicker">MANUAL DE SUPERVIVENCIA</span>
        <h2 id="howto-title" className="modal-title">
          CÓMO JUGAR
        </h2>
        <div className="howto-list">
          <section className="howto-item">
            <span className="howto-num" style={{ backgroundColor: "#ffe1ec" }}>
              1
            </span>
            <div>
              <h3>Muévete con un dedo</h3>
              <p>
                Arrastra el joystick o toca cualquier punto de la banqueta para
                estirar tus tentáculos hacia allá. El chicle te sigue con
                física elástica.
              </p>
            </div>
          </section>
          <section className="howto-item">
            <span className="howto-num" style={{ backgroundColor: "#dcefff" }}>
              2
            </span>
            <div>
              <h3>Absorbe lo que puedas</h3>
              <p>
                Solo comes objetos de tu nivel o menores. Si traen candado,
                todavía son muy grandes. Lo absorbido se queda pegado a tu
                cuerpo y gira contigo.
              </p>
            </div>
          </section>
          <section className="howto-item">
            <span className="howto-num" style={{ backgroundColor: "#ffe4d2" }}>
              3
            </span>
            <div>
              <h3>Esquiva los peligros</h3>
              <ul className="howto-hazards">
                <li>
                  <b className="dot dot-red" />{" "}
                  <span>
                    <strong>Tenis:</strong> aparece un aro rojo 1.5 s antes. Si
                    estás dentro, toca <strong>ESTIRAR</strong> para pegarte a
                    la suela. En nivel 3 o más te pegas automático.
                  </span>
                </li>
                <li>
                  <b className="dot dot-teal" />{" "}
                  <span>
                    <strong>Espátula:</strong> barre en línea recta. Sal de la
                    franja roja y cámbiate de carril.
                  </span>
                </li>
                <li>
                  <b className="dot dot-orange" />{" "}
                  <span>
                    <strong>Charco:</strong> el agua caliente te derrite si te
                    quedas dentro. No te detengas.
                  </span>
                </li>
              </ul>
            </div>
          </section>
          <section className="howto-item">
            <span className="howto-num" style={{ backgroundColor: "#fff0bf" }}>
              4
            </span>
            <div>
              <h3>Gana y mejora</h3>
              <p>
                Cada ronda dura 75 segundos y te da Pegajosidad. Compra
                Elasticidad, Velocidad, Resistencia al calor y Multiplicador de
                valor: son permanentes en este dispositivo.
              </p>
            </div>
          </section>
        </div>
        <p className="howto-keys">
          <span className="keycap">WASD</span> o flechas para moverte ·{" "}
          <span className="keycap">ESPACIO</span> para Estirar ·{" "}
          <span className="keycap">P</span> pausa
        </p>
        <button
          type="button"
          className="btn-play btn-play-small modal-primary"
          data-testid="howto-close"
          onClick={onClose}
        >
          <span className="btn-play-text">¡ENTENDIDO!</span>
          <span className="btn-play-icon" aria-hidden="true">
            <CheckIcon size={21} />
          </span>
        </button>
      </div>
    </div>
  );
}

interface InstallHelpProps {
  onClose: () => void;
}

export function InstallHelp({ onClose }: InstallHelpProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-title"
      data-testid="install-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-card install-card">
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Cerrar ayuda de instalación"
        >
          <CloseIcon size={19} />
        </button>
        <div className="install-badge" aria-hidden="true">
          <InstallIcon size={26} />
        </div>
        <span className="modal-kicker">PWA · JUEGA SIN NAVEGADOR</span>
        <h2 id="install-title" className="modal-title">
          INSTALA CHICLE
        </h2>
        <p className="modal-sub">
          Se instala desde el navegador y se abre a pantalla completa, como una
          app. Necesita HTTPS (Vercel ya lo incluye).
        </p>
        <div className="install-steps">
          <section>
            <h3>iPhone / iPad · Safari</h3>
            <p>
              Toca <strong>Compartir</strong> y elige{" "}
              <strong>Añadir a pantalla de inicio</strong>. Confirma con{" "}
              <strong>Añadir</strong>.
            </p>
          </section>
          <section>
            <h3>Android · Chrome</h3>
            <p>
              Abre el menú <strong>⋮</strong> y toca{" "}
              <strong>Instalar aplicación</strong> o{" "}
              <strong>Añadir a pantalla de inicio</strong>.
            </p>
          </section>
          <section>
            <h3>Computadora · Chrome / Edge</h3>
            <p>
              Busca el icono de instalar en la barra de direcciones o entra al
              menú <strong>⋮</strong> → <strong>Instalar Chicle</strong>.
            </p>
          </section>
        </div>
        <button
          type="button"
          className="btn-play btn-play-small modal-primary"
          data-testid="install-close"
          onClick={onClose}
        >
          <span className="btn-play-text">ENTENDIDO</span>
        </button>
      </div>
    </div>
  );
}
