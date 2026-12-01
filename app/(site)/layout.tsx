import type { ReactNode } from 'react';
import '../globals.css';
import { Stage } from '@/components/Stage';
import { PencilDefs } from '@/components/Brand';
import { BackToTop } from '@/components/BackToTop';
import { Crt, MenuBar, StatusBar } from '@/components/Monitor';

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <PencilDefs />
      <Stage chrome={<><MenuBar /><StatusBar /></>}>
        <div id="contenido">{children}</div>
        <BackToTop />
      </Stage>
      <Crt />
    </div>
  );
}
