# PollMaster - AI-Assisted Polling Application

A modern polling application built with Next.js, Supabase, and AI-assisted development tools. Create polls, share them via QR codes, and collect real-time responses from your audience.

## Features

- **User Authentication**: Secure user registration and login using Supabase Auth
- **Poll Creation**: Create polls with multiple choice questions and answers
- **QR Code Sharing**: Generate QR codes for instant poll sharing
- **Real-time Results**: View live voting results with beautiful charts
- **Responsive Design**: Modern UI built with Tailwind CSS and shadcn/ui
- **Vote Management**: Prevent duplicate votes and track voting statistics

## Technology Stack

- **Framework**: Next.js 15 (App Router)
- **Database & Auth**: Supabase
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui
- **QR Code Generation**: qrcode
- **Charts**: Recharts
- **Icons**: Lucide React
- **Deployment**: Vercel

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd alx-polly
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your project URL and anon key
3. Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Set up Database

Run the SQL schema in your Supabase SQL editor:

```sql
-- Copy and paste the contents of supabase-schema.sql
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## AI Tools Used in Development

This project was built using various AI-powered development tools:

### 1. **Planning & Design**
- **AI Chat (Claude/ChatGPT)**: Used for structuring data models, defining API routes, and outlining user flows
- **Architecture decisions**: AI helped design the database schema and component structure

### 2. **UI Generation**
- **shadcn/ui**: Rapidly created and iterated on UI components
- **Tailwind CSS**: AI-assisted styling and responsive design
- **Component library**: Pre-built components for forms, displays, and layouts

### 3. **Code Generation & Assistance**
- **Cursor AI**: Extensively used for writing Next.js components, API route handlers, and database interaction logic
- **TypeScript**: AI-assisted type definitions and error handling
- **React patterns**: Modern React hooks and component patterns

### 4. **Database Integration**
- **Supabase client**: AI helped with database queries and real-time subscriptions
- **Row Level Security**: AI-assisted policy creation for data security

### 5. **Testing & Debugging**
- **AI debugging**: Used AI tools to understand errors and refactor code
- **Error handling**: AI-assisted error boundary implementation

## Project Structure

```
alx-polly/
├── app/
│   ├── (auth)/           # Authentication pages
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/      # Dashboard pages
│   │   ├── create/
│   │   └── layout.tsx
│   ├── poll/[id]/        # Public poll voting
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   └── ui/               # shadcn/ui components
├── lib/
│   ├── contexts/         # React contexts
│   ├── supabase/         # Supabase client config
│   └── types/            # TypeScript types
├── middleware.ts         # Auth middleware
└── supabase-schema.sql   # Database schema
```

## Key Features Implementation

### Authentication
- Supabase Auth integration
- Protected routes with middleware
- User context for state management

### Poll Management
- CRUD operations for polls and options
- Real-time vote counting
- Poll status management (active/inactive)

### QR Code Sharing
- Automatic QR code generation
- Copy-to-clipboard functionality
- Responsive QR code display

### Voting System
- Anonymous voting with IP tracking
- Duplicate vote prevention
- Real-time results display

## Deployment

### Vercel Deployment

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Environment Variables for Production

```env
NEXT_PUBLIC_SUPABASE_URL=your_production_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_production_service_role_key
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is part of the "AI for Developers" program and is for educational purposes.

## Support

For questions or issues, please open an issue in the repository or contact the development team.

---

**Built with ❤️ using AI-assisted development tools**