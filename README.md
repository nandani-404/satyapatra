# SatyaPatra for Academia

A modern, futuristic, and professional frontend UI for a web application that provides secure, scalable, and AI-powered verification for academic certificates. Built with React, Vite, and modern CSS with glassmorphism effects.

## 🚀 Features

### Core Functionality
- **Certificate Verification**: Upload certificates or enter details manually for instant verification
- **AI-Powered Analysis**: OCR extraction, tamper detection, and blockchain validation
- **Role-Based Access**: Different interfaces for Students, Employers, Institutions, and Admins
- **Real-Time Results**: Instant verification with confidence scores and detailed reports

### Design Features
- **Modern Glassmorphism UI**: Blurred backgrounds, semi-transparent cards, and subtle shadows
- **Responsive Design**: Fully responsive across mobile, tablet, and desktop
- **Dark Mode Support**: Toggle between light and dark themes
- **Smooth Animations**: Hover effects, fade-ins, and microinteractions
- **Professional Typography**: Inter font family for clean, readable text

### Pages & Components

#### Public Pages
- **Landing Page**: Hero section with features, stats, and CTAs
- **Login/Signup**: Role-based authentication with form validation
- **Certificate Verification**: Upload or manual entry with drag-and-drop support

#### User Dashboards
- **Institution Portal**: Dashboard for universities with analytics and certificate management
- **Admin Dashboard**: Comprehensive system management and fraud detection
- **Profile Settings**: User preferences, security settings, and notifications

#### Verification System
- **Verification Report**: Detailed results with confidence scores and risk assessment
- **Real-Time Status**: Verified, Suspicious, or Forged with visual indicators
- **Downloadable Reports**: PDF generation for verification results

## 🎨 Design System

### Color Palette
- **Primary**: Blue to Indigo gradients (#3b82f6, #6366f1, #8b5cf6)
- **Success**: Green (#10b981)
- **Warning**: Yellow (#f59e0b)
- **Error**: Red (#ef4444)
- **Glass Effects**: Semi-transparent backgrounds with backdrop blur

### Typography
- **Font Family**: Inter (Google Fonts)
- **Weights**: 300, 400, 500, 600, 700, 800, 900
- **Responsive Sizes**: From 0.75rem to 3rem

### Components
- **Cards**: Glassmorphism with rounded corners and subtle shadows
- **Buttons**: Gradient backgrounds with hover animations
- **Forms**: Clean inputs with focus states and validation
- **Tables**: Responsive data tables with sorting and filtering
- **Charts**: Placeholder areas for analytics visualization

## 🛠️ Technology Stack

- **Frontend**: React 18 with Hooks
- **Build Tool**: Vite
- **Routing**: React Router DOM
- **Styling**: CSS-in-JS with styled-jsx
- **Icons**: Font Awesome 6
- **Fonts**: Google Fonts (Inter)

## 📱 Responsive Design

The application is fully responsive with breakpoints:
- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

### Mobile Features
- Collapsible navigation menus
- Touch-friendly interface elements
- Optimized form layouts
- Swipe gestures for navigation

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ 
- npm or yarn
 - Supabase project (URL + service role key)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd satyapatra-academia
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment for backend**
   Create a `.env` file at the project root with:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET` (access token secret)
   - `JWT_ACCESS_EXPIRES_IN` (e.g., `15m`)
   - `JWT_REFRESH_SECRET`
   - `JWT_REFRESH_EXPIRES_IN` (e.g., `7d`)
   - `SESSION_SECRET`
   - `ALLOWED_ORIGINS` (comma-separated, e.g., `http://localhost:5173`)

4. **Run Supabase migration**
   - Open `server/migrations/001_schema.sql` in Supabase SQL editor and run it.

5. **Seed demo data**
   ```bash
   node server/scripts/seed-supabase.js
   ```

6. **Start backend and frontend**
   ```bash
   npm run server
   npm run dev
   ```

4. **Open in browser**
   Navigate to `http://localhost:3000`

### Build for Production

```bash
npm run build
```

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Navbar.jsx      # Navigation component
│   ├── Footer.jsx      # Footer component
│   └── ThemeToggle.jsx # Dark/Light mode toggle
├── pages/              # Page components
│   ├── LandingPage.jsx
│   ├── LoginPage.jsx
│   ├── SignupPage.jsx
│   ├── VerificationPage.jsx
│   ├── VerificationReportPage.jsx
│   ├── InstitutionPortal.jsx
│   ├── AdminDashboard.jsx
│   └── ProfileSettings.jsx
├── styles/             # Global styles
│   └── global.css      # Design system and utilities
├── server/             # Express backend (DigiLocker integration)
│   ├── index.js        # Server bootstrap
│   ├── config.js       # Env-driven config
│   ├── routes/         # auth, user, files, meta
│   └── utils/          # http helpers
├── App.jsx             # Main app component
└── main.jsx            # Entry point
```

## 🎯 Key Features Implementation

### Authentication System
- Role-based login with automatic redirects
- Form validation with real-time feedback
- Password strength indicators
- Two-factor authentication toggle

### Certificate Verification
- Drag-and-drop file upload
- Manual entry forms
- QR code scanning option
- Real-time verification status

### Dashboard Analytics
- Interactive statistics cards
- Chart placeholders for data visualization
- Activity feeds and notifications
- Export functionality for reports

### Security Features
- Session management
- Role-based access control
- Fraud detection indicators
- Blacklist management

## 🔧 Customization

### Theme Customization
The design system uses CSS custom properties for easy theming:

```css
:root {
  --primary-gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  --glass-bg: rgba(255, 255, 255, 0.1);
  --font-family: 'Inter', sans-serif;
}
```

### Component Styling
All components use styled-jsx for scoped styling with access to CSS variables.

## 📊 Performance

- **Lazy Loading**: Components loaded on demand
- **Optimized Images**: Responsive image handling
- **CSS Optimization**: Minimal CSS with efficient selectors
- **Bundle Size**: Optimized with Vite's tree-shaking

## 🔒 Security Considerations

- **Input Validation**: Client-side and server-side validation
- **XSS Protection**: Sanitized user inputs
- **CSRF Protection**: Token-based authentication
- **Secure Headers**: Content Security Policy ready

## 🌐 Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📞 Support

For support and questions, please contact the development team or create an issue in the repository.

---

Built with ❤️ for academic integrity and certificate verification.