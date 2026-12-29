import { Font } from '@react-pdf/renderer';
import regular from '../../assets/fonts/Barlow_400Regular.ttf?url';
import semibold from '../../assets/fonts/Barlow_600SemiBold.ttf?url';
import bold from '../../assets/fonts/Barlow_700Bold.ttf?url';
import condensed from '../../assets/fonts/BarlowCondensed_700Bold.ttf?url';

// Sous Vitest, les polices se lisent sur le disque et non sur le serveur web.
const racine = import.meta.env.MODE === 'test' ? process.cwd() : '';
const resolve = (url: string) => racine + url;

export function registerFonts(): void {
  Font.register({
    family: 'Barlow',
    fonts: [
      { src: resolve(regular), fontWeight: 400 },
      { src: resolve(semibold), fontWeight: 600 },
      { src: resolve(bold), fontWeight: 700 },
    ],
  });
  Font.register({ family: 'Barlow Condensed', fonts: [{ src: resolve(condensed), fontWeight: 700 }] });
  Font.registerHyphenationCallback((mot) => [mot]);
}
