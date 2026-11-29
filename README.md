# StudentBudget 💰

**StudentBudget** is an Android application designed to help students manage their personal finances, track income and expenses, and monitor their budgets.

The application combines native Android development with a WebView-based interface and Firebase services for authentication and cloud data storage.

## ✨ Features

- **User Authentication**
    - Create an account
    - Secure login
    - Password reset

- **Dashboard**
    - View total income
    - Track total expenses
    - Monitor current balance
    - View recent transactions
    - Monitor budget information

- **Transaction Management**
    - Add income and expenses
    - Organize transactions by category
    - View transaction history

- **Budget Management**
    - Create monthly budgets
    - Set category budgets
    - Create savings goals
    - Track budget usage

- **Financial Statistics**
    - Monthly, quarterly, and yearly views
    - Income and expense charts
    - Expense distribution by category
    - Financial insights

- **User Profile**
    - View and edit personal information
    - Change password
    - Choose preferred display currency

## 🛠️ Technologies

| Technology | Purpose |
|---|---|
| Java | Native Android development |
| Android Studio | Development environment |
| HTML5 | User interface structure |
| CSS3 | User interface styling |
| JavaScript | Frontend logic |
| WebView | Integration between Android and web interface |
| Firebase Authentication | User authentication |
| Cloud Firestore | Cloud database |
| Gradle | Build and dependency management |

## 🏗️ Architecture

StudentBudget uses a hybrid Android architecture:

- **Java layer:** Handles native Android functionality and communication with Firebase.
- **WebView layer:** Displays the application interface using HTML, CSS, and JavaScript.
- **Firebase layer:** Provides authentication and cloud data persistence.

JavaScript communicates with the Android layer through a JavaScript interface.

## 📁 Project Structure

```text
StudentBudget/
├── app/
│   └── src/
│       └── main/
│           ├── java/
│           │   └── com/example/studentbudget/
│           │       ├── MainActivity.java
│           │       └── WebAppInterface.java
│           ├── assets/
│           │   └── www/
│           │       ├── css/
│           │       ├── js/
│           │       ├── index.html
│           │       ├── login.html
│           │       ├── register.html
│           │       ├── transactions.html
│           │       ├── budget.html
│           │       ├── statistics.html
│           │       └── profile.html
│           └── res/
├── gradle/
├── build.gradle
├── settings.gradle
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Android Studio
- JDK compatible with the project's Gradle configuration
- Android SDK
- A Firebase project

### Installation

1. Clone the repository:

```bash
git clone https://github.com/aminelanouar3/StudentBudget.git
```

2. Open the project in Android Studio.

3. Create or configure a Firebase project.

4. Enable **Email/Password Authentication** in Firebase Authentication.

5. Create a Cloud Firestore database.

6. Add your Firebase configuration file:

```text
app/google-services.json
```

7. Configure your Firestore security rules for authenticated users.

8. Sync Gradle and run the application on an Android emulator or physical device.

## 💱 Currency Support

Users can choose their preferred display currency in their profile.

**Note:** Currency selection currently changes the displayed currency format and symbol. It does not perform real-time exchange-rate conversion.

## 🔐 Security

- Firebase Authentication manages user identity.
- User data is organized under individual Firebase user IDs.
- Firestore security rules restrict access to authenticated users' own data.

## 📸 Screenshots

Here is a preview of the StudentBudget application.

### Authentication

![Login Screen](screenshots/login.png)

### Dashboard

![Dashboard](screenshots/dashboard.png)

### Transactions

![Transactions](screenshots/transactions.png)

### Budget Management

![Budget Management](screenshots/budget.png)

### Financial Statistics

![Statistics](screenshots/statistics.png)

### User Profile

![User Profile](screenshots/profile.png)


## 👨‍💻 Author

**Moahmed Amine Lanouar**
**Etudiant en Troisième année Licence Technologies de l'informatique Spécialité Developpement des Systemes d'informations**
**Cette projet s'inscrire dans mon mini-projet d'Atelier Développement Mobile **
GitHub: [@aminelanouar3](https://github.com/aminelanouar3)

## 📄 License

This project is currently available without a specified open-source license.
