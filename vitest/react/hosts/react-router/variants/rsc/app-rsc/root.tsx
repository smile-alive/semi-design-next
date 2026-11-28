// No Scripts: the RSC framework injects its own bootstrap
import type { ReactNode } from 'react';
import { Links, Meta, Outlet, ScrollRestoration } from 'react-router';
import { Hydrated } from '../app/hydrated';

export function Layout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <Meta />
                <Links />
            </head>
            <body>
                {children}
                <Hydrated />
                <ScrollRestoration />
            </body>
        </html>
    );
}

export default function App() {
    return <Outlet />;
}
