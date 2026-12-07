# 📚 Digital Library Management System

A full-stack Digital Library Management System developed using Java 25, Spring Boot, Spring Security, Spring Data JPA, Hibernate, MySQL, JWT, HTML5, CSS3, and JavaScript.

The application follows a layered backend architecture with RESTful APIs and integrates a responsive frontend with a MySQL database.

It provides separate Admin and User dashboards, secure JWT-based authentication, role-based authorization, and comprehensive library management functionalities.

## 🚀 Features

### 👨‍💼 Admin
- Admin login with JWT authentication.
- Dashboard with library statistics.
- Add, update, delete, and manage books.
- View and manage registered users.
- Monitor issued books and reservations.
- Manage fines.
- View and manage contact messages.

### 👤 User
- User registration and secure login.
- Browse and search available books.
- Borrow books and manage borrowing activities.
- Reserve books.
- View borrowed books and reservation history.
- Track fines.
- Manage profile information.

### 🔐 Security
- JWT-based authentication.
- Spring Security integration.
- Role-based access control (ADMIN and USER).
- Protected REST API endpoints.
- Bearer token validation.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Backend | Java, Spring Boot |
| Security | Spring Security, JWT |
| Database | MySQL |
| ORM | Spring Data JPA, Hibernate |
| Frontend | HTML, CSS, JavaScript |
| Build Tool | Maven |
| API Testing | Postman |
| Version Control | Git, GitHub |

## 🏗️ Application Architecture

The application follows a layered architecture:

```text
Frontend (HTML, CSS, JavaScript)
              |
              | HTTP Requests / JSON
              |
       Spring Boot REST API
              |
       Security / JWT Filter
              |
          Controller
              |
           Service
              |
          Repository
              |
       Spring Data JPA
              |
          Hibernate
              |
            MySQL
```

## ⚙️ Prerequisites

Make sure you have installed:

- Java JDK 25
- MySQL Server
- Git
- Maven (optional, as Maven Wrapper is included)

## 💻 Installation and Setup

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

Navigate into the project:

```bash
cd digital-library
```

### 2. Create the MySQL Database

Open MySQL Workbench or your MySQL terminal and execute:

```sql
CREATE DATABASE digital_library;
```

### 3. Configure Environment Variables

The application uses environment variables to protect database credentials and JWT secrets.

In PowerShell, configure your MySQL password:

```powershell
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"
```

Generate a secure JWT secret:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
```

**Important:** Configure both environment variables before starting the application. Never commit actual passwords or secrets to GitHub.

### 4. Run the Application

Execute:

```powershell
.\mvnw.cmd spring-boot:run
```

The application runs at:

```text
http://localhost:8082/
```
## 🔑 Login Instructions

After successfully starting the application, open:

`http://localhost:8082/`

### 1. User Access
- New users can create an account using the **Register** option.
- After registration, users can log in using their registered email address and password.
- Successful login redirects users to the User Dashboard.

### 2. Admin Access
- Administrators can log in through the same login page.
- Admin access requires an account with the `ADMIN` role.
- The Admin Dashboard provides access to book management, user management, issued books, reservations, fines, and contact messages.

**Note:** The application does not provide publicly shared default Admin credentials. An administrator account must be provisioned securely in the database with the appropriate role. Never assign yourself an Admin role through an ordinary public registration process.

Spring Boot and Hibernate manage the database table creation and updates through the configured JPA settings.

## 🔑 Authentication

The application uses JWT authentication.

1. Users log in with their registered credentials.
2. The backend validates the credentials.
3. A JWT token is generated after successful authentication.
4. The frontend uses the Bearer token for protected API requests.
5. Spring Security validates the token and enforces role-based access.

## 📂 Project Structure

```text
digital-library/
│
├── src/
│   └── main/
│       ├── java/
│       │   └── com/library/digital_library/
│       │       ├── config/
│       │       ├── controller/
│       │       ├── dto/
│       │       ├── entity/
│       │       ├── repository/
│       │       ├── security/
│       │       └── service/
│       │
│       └── resources/
│           ├── static/
│           └── application.yml
│
├── .gitignore
├── mvnw
├── mvnw.cmd
└── pom.xml
```

## 🎯 Project Objective

The objective of this project is to develop a secure and user-friendly digital library platform that simplifies book management, borrowing, reservations, and administrative operations.

It also demonstrates practical implementation of REST APIs, Spring Boot architecture, database integration, JWT authentication, and frontend-backend integration.

## 👨‍💻 Author

**Vikram M R**

GitHub: [vikrammr198-lgtm](https://github.com/vikrammr198-lgtm)

---

⭐ If you find this project interesting, consider giving the repository a star!