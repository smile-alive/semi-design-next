// The layer order comes first, and the root layout loads before every page
import './semi-layer.css';
import './tailwind.css';

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
