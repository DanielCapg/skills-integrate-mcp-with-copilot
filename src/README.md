# Mergington High School Activities API

A super simple FastAPI application that allows students to view and sign up for extracurricular activities.

## Features

- View all available extracurricular activities
- Sign up for activities

## Getting Started

1. Install the dependencies:

   ```
   pip install fastapi uvicorn
   ```

2. Run the application:

   ```
   python app.py
   ```

3. Open your browser and go to:
   - API documentation: http://localhost:8000/docs
   - Alternative documentation: http://localhost:8000/redoc

## API Endpoints

| Method | Endpoint                                                          | Description                                                         |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| GET    | `/activities`                                                     | Get activities and participant counts, without participant emails   |
| POST   | `/activities/{activity_name}/signup?email=student@mergington.edu` | Sign up and receive a private cancellation receipt                  |
| GET    | `/activities/{activity_name}/registration`                        | View your registration using its receipt                            |
| DELETE | `/activities/{activity_name}/unregister`                          | Cancel your registration using its receipt                           |

Send the receipt in the `Authorization: Bearer <receipt>` header when viewing
or cancelling a registration. Treat it as a secret: it authorizes access to
that registration. Receipts and registrations are stored in memory and are
cleared when the server restarts. Receipts are issued only for new signups;
existing seeded registrations do not have a self-service cancellation receipt.
Teacher-initiated cancellation is not available until the application has a
secure teacher authentication system.

## Data Model

The application uses a simple data model with meaningful identifiers:

1. **Activities** - Uses activity name as identifier:

   - Description
   - Schedule
   - Maximum number of participants allowed
   - List of student emails who are signed up

2. **Students** - Uses email as identifier:
   - Name
   - Grade level

All data is stored in memory, which means data will be reset when the server restarts.
