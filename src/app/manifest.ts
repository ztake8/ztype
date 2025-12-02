import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'ZTYPE Secure Messaging',
        short_name: 'ZTYPE',
        description: 'Ultra-secure encrypted document sharing and messaging platform',
        start_url: '/',
        display: 'standalone',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
            {
                src: '/ztype-logo-pro.png',
                sizes: '192x192',
                type: 'image/png',
            },
            {
                src: '/ztype-logo-pro.png',
                sizes: '512x512',
                type: 'image/png',
            },
        ],
    };
}
