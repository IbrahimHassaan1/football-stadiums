import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import { appWithTranslation } from 'next-i18next';
import '../i18n'; // initialize shared i18n
import { SignalRProvider } from '../context/SignalRContext';

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <SignalRProvider>
      <Component {...pageProps} />
    </SignalRProvider>
  );
}

export default appWithTranslation(MyApp);
