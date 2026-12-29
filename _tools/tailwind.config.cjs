// Regenerate with npx tailwindcss@3.4.17 -c _tools/tailwind.config.cjs -o assets/site.css --minify
module.exports = {
    content: ['./*.html'],
    theme: {
        extend: {
            colors: {
                brand: {
                    50: '#f0fdf4',
                    100: '#dcfce7',
                    600: '#16a34a',
                    800: '#166534',
                    900: '#1b4332', /* Deep Steppe Green */
                    dark: '#0f291e'
                },
                gold: {
                    400: '#e5ab58',
                    500: '#d4a373', /* Nomadic Ochre/Gold */
                    600: '#c58b2a',
                    700: '#996715'
                },
                sand: '#fbf9f5'
            },
            fontFamily: {
                sans: ['"Noto Sans JP"', 'sans-serif'],
                serif: ['"Noto Serif JP"', 'serif'],
            }
        }
    }
};
