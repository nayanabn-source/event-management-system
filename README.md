# Event Management System

A MERN stack web application for creating, publishing, browsing, and registering for events.

## Features

- User registration and login with JWT authentication
- Attendee, organizer, and admin roles
- Event browsing with search and category filters
- Event creation for organizers and admins
- Event registration with capacity checks
- Personal ticket/registration view
- Organizer dashboard with event, registration, and revenue stats
- MongoDB seed script with demo users and events

## Tech Stack

- MongoDB and Mongoose
- Express.js and Node.js
- React with Vite
- JWT authentication
- CSS responsive interface

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create environment files:

   ```bash
   copy server\.env.example server\.env
   copy client\.env.example client\.env
   ```

3. Make sure MongoDB is running locally, or update `server/.env` with your MongoDB Atlas URI.

   For the most consistent local development, use a local MongoDB database:

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/event_management
   ```

   If you use MongoDB Atlas, make sure your current IP address is allowed in Atlas Network Access.

4. Seed demo data without deleting your existing database:

   ```bash
   npm run seed
   ```

   Only use this command when you intentionally want to wipe and recreate demo data:

   ```bash
   npm run seed:reset
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

The frontend runs at `http://localhost:5173` and the API runs at `http://localhost:5000`.

If port `5173` is already in use, close the old terminal running this project and run `npm run dev` again.

## Demo Accounts

- Admin: `admin@example.com` / `password123`
- Attendee: `attendee@example.com` / `password123`

## API Routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/events`
- `GET /api/events/:id`
- `POST /api/events`
- `PUT /api/events/:id`
- `DELETE /api/events/:id`
- `GET /api/events/stats`
- `GET /api/registrations/mine`
- `POST /api/registrations/:eventId`
- `PATCH /api/registrations/:id/cancel`
