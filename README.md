# SMART ENROLL

**Web-Based Enrollment Portal for Colegio de Naujan**

A complete, functional, responsive, and secure web-based enrollment management system providing an online enrollment platform for students and an administrative management system for authorized school personnel.

## Features

### Student Portal
- Student account registration with validation
- Multi-step enrollment registration process
- Document upload and requirement tracking
- Subject selection with schedule viewing
- Real-time enrollment status monitoring
- Notifications for application updates

### Admin Portal
- Comprehensive dashboard with real-time statistics
- Student management
- Enrollment application review and approval
- Requirements configuration
- Academic program and curriculum management
- Subject and schedule management
- Enrollment period configuration
- Reports and exports

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Authentication + Storage)
- **Routing**: React Router v6
- **Icons**: Lucide React
- **Charts**: Recharts
- **Validation**: Zod

## Project Structure

```
smart-enroll/
├── src/
│   ├── components/
│   │   ├── common/         # Reusable UI components
│   │   ├── student/        # Student-specific components
│   │   └── admin/          # Admin-specific components
│   ├── pages/
│   │   ├── auth/           # Authentication pages
│   │   ├── student/        # Student pages
│   │   └── admin/          # Admin pages
│   ├── lib/                # Core libraries and contexts
│   ├── services/           # API services
│   ├── types/              # TypeScript type definitions
│   ├── hooks/              # Custom React hooks
│   ├── utils/              # Utility functions
│   └── assets/             # Static assets
├── public/                 # Public assets
└── ...config files
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Supabase account

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd smart-enroll
```

2. Install dependencies:
```bash
# If you encounter dependency conflicts, use:
npm install --legacy-peer-deps
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your Supabase credentials:
```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Set up the database:
   - Run the SQL migration scripts in your Supabase SQL Editor
   - Configure Row Level Security (RLS) policies
   - Set up storage buckets for document uploads

5. Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Build for Production

```bash
npm run build
npm run preview
```

## User Roles

- **System Administrator**: Full system access and configuration
- **Registrar/Enrollment Staff**: Application review and approval
- **Student**: Registration, enrollment, and document submission

## Security Features

- Role-based access control
- Server-side validation
- Secure password hashing
- File type and size validation
- SQL injection protection
- XSS protection
- Audit logging

## Development Guidelines

1. Use TypeScript for type safety
2. Follow the existing component structure
3. Implement proper error handling
4. Add loading states for async operations
5. Validate user inputs on both client and server
6. Test all user workflows before committing
7. Write clean, documented code

## License

Proprietary - Colegio de Naujan

## Support

For technical support, contact the development team.
