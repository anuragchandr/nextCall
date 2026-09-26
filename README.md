# JobTrack Pro

A comprehensive job application tracking application built with Next.js, TypeScript, and MongoDB.

## Overview

JobTrack Pro helps students and professionals efficiently manage and track job applications from initial submission through offer acceptance. Features include application management, analytics, interview scheduling, and deadline tracking.

## Tech Stack

- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript
- **Database:** MongoDB
- **Authentication:** NextAuth/JWT
- **Styling:** Tailwind CSS
- **Linting:** ESLint

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- MongoDB connection

### Installation

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables (create `.env.local`):

```env
MONGODB_URI=your_mongodb_connection_string
NEXTAUTH_SECRET=your_secret_key
NEXTAUTH_URL=http://localhost:3000
```

3. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Project Structure

```
app/
├─ (auth)/          # Authentication pages (login, register)
├─ dashboard/       # Dashboard page
├─ applications/    # Job applications management
├─ analytics/       # Analytics and reporting
├─ calendar/        # Calendar view
├─ profile/         # User profile
├─ settings/        # Settings
└─ api/             # API routes

components/         # Reusable React components
lib/               # Utility functions and helpers
models/            # Database schemas
services/          # Business logic services
middleware.ts      # Next.js middleware
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Features

- **Authentication** - Secure user registration and login
- **Job Management** - Create, read, update, and delete job applications
- **Dashboard** - View application statistics and recent activity
- **Analytics** - Track application status, conversion rates, and trends
- **Calendar** - Schedule and track interviews and deadlines
- **Search & Filter** - Quickly find applications
- **Responsive Design** - Works on desktop and mobile

## API Documentation

See [PRD.md](../PRD.md) for complete API endpoint documentation.

## Contributing

Contributions are welcome! Please ensure code follows the ESLint configuration.
