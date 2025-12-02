export const config = {
    supabase: {
        url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
        anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
    admin: {
        email: process.env.ADMIN_EMAIL,
    },
    app: {
        url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    },
};

// Validation
const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
];

if (typeof window === 'undefined') {
    // Server-side validation
    requiredVars.forEach((key) => {
        if (!process.env[key]) {
            console.warn(`Missing environment variable: ${key}`);
        }
    });
}
