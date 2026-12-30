# Giro — Business Management System

Giro is a business management system designed to help small businesses manage inventory, sales, stock movements, and financial performance through a simple and organized interface.

The project is being developed with React, Vite, Python, Flask, and SQLite.

## Overview

Giro aims to simplify everyday business operations by bringing essential management tools together in one place.

### Features

- **Dashboard:** Overview of sales, gross profit, average ticket, and inventory value.
- **Product Management:** Register products, prices, costs, and stock levels.
- **Sales Management:** Record sales and automatically update inventory.
- **Stock Movements:** Track incoming and outgoing products.
- **Replenishment Alerts:** Identify products that have reached their minimum stock level.
- **Financial Results:** Monitor recorded sales and estimated gross profit.

## Technologies

**Frontend**
- React
- JavaScript
- Vite
- CSS

**Backend**
- Python
- Flask
- Flask-CORS

**Database**
- SQLite

## Project Structure

```text
Giro/
├── backend/
│   ├── app.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── style.css
├── .gitignore
└── README.md
```

## Getting Started

### Requirements

- Python 3.10+
- Node.js 20.19+ or 22.12+

### 1. Clone the repository

```bash
git clone https://github.com/VictorHugo0112/Giro.git
cd Giro
```

### 2. Set up the backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

**Windows**
```bash
.venv\Scripts\activate
```

**Linux / macOS**
```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the Flask server:

```bash
python app.py
```

The API will be available at:

`http://127.0.0.1:5000`

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL provided by Vite, usually:

`http://localhost:5173`

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | API status |
| GET | `/api/dashboard` | Dashboard information |
| GET | `/api/products` | List products |
| POST | `/api/products` | Register a product |
| PUT | `/api/products/:id` | Update a product |
| GET | `/api/sales` | List sales |
| POST | `/api/sales` | Register a sale |
| GET | `/api/movements` | List stock movements |
| POST | `/api/movements` | Register a movement |
| GET | `/api/results` | Financial results |

## Project Status

**Early development — Reconstruction in progress.**

This repository contains an independent reconstruction of the Giro demonstration interface and its core management features. It is not the recovered original source code.

The current version uses local SQLite storage and includes demonstration product data. Advanced features and improvements are planned.

## Author

**Victor Hugo**

GitHub: [@VictorHugo0112](https://github.com/VictorHugo0112)

---

*Building practical solutions through code.*
