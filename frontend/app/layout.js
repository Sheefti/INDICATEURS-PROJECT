'use client';
import '../public/css/globals.css'; // ✅ Import du CSS global
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider } from "./context/ConfigContext";
//import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

const queryClient = new QueryClient();

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <div className="appLayout">
          <QueryClientProvider client={queryClient}>
            <ConfigProvider> {children} </ConfigProvider>
          </QueryClientProvider>
        </div>
        <footer> © 2026 </footer>
      </body>
    </html>
  );
}