/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './gioi-thieu/**/*.html',
    './blog/**/*.html',
    './script.js',
    './assets/js/**/*.js'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          cyan: '#0DADD2',
          cyanHover: '#0B93B3',
          cyanSoft: '#E7F7FC',
          navy: '#033954',
          navyLight: '#084673',
          ink: '#383838',
          gray: '#E9E9EC',
          bg: '#F7F9FC'
        }
      },
      fontFamily: {
        display: ['Poppins', 'sans-serif'],
        sans: ['Inter', 'sans-serif']
      },
      boxShadow: {
        soft: '0 10px 30px -5px rgba(0, 49, 84, 0.06)',
        'cyan-glow': '0 12px 28px -6px rgba(0, 169, 210, 0.35)',
        'navy-card': '0 20px 45px -12px rgba(0, 49, 84, 0.28)'
      }
    }
  },
  plugins: []
};
