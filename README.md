# Inventory Management API with Pessimistic & Optimistic Locking

## Project Overview

This project implements a REST API that simulates an inventory management system for an e-commerce environment.
It demonstrates two important database concurrency control strategies:

* **Pessimistic Locking**
* **Optimistic Locking**

The system processes concurrent order requests while preventing race conditions and maintaining data integrity.

The application is fully containerized using **Docker and Docker Compose** and uses **PostgreSQL** as the database.

---

# Tech Stack

* Node.js
* Express.js
* PostgreSQL
* Docker
* Docker Compose

---

# Project Structure

```
inventory-locking-api
│
├── src
│   ├── index.js
│   ├── db.js
│   └── routes
│       ├── products.js
│       └── orders.js
│
├── seeds
│   └── init.sql
│
├── screenshots
│
├── Dockerfile
├── docker-compose.yml
├── concurrent-test.sh
├── monitor-locks.sh
├── .env.example
├── package.json
└── README.md
```

---

# Database Schema

## Products Table

| Column  | Type    | Description                 |
| ------- | ------- | --------------------------- |
| id      | SERIAL  | Primary key                 |
| name    | VARCHAR | Product name                |
| stock   | INTEGER | Available quantity          |
| version | INTEGER | Used for optimistic locking |

Constraint:

```
CHECK (stock >= 0)
```

---

## Orders Table

| Column           | Type      | Description       |
| ---------------- | --------- | ----------------- |
| id               | SERIAL    | Primary key       |
| product_id       | INTEGER   | Product reference |
| quantity_ordered | INTEGER   | Ordered quantity  |
| user_id          | VARCHAR   | User identifier   |
| status           | VARCHAR   | SUCCESS / FAILED  |
| created_at       | TIMESTAMP | Order timestamp   |

---

# Setup Instructions

## 1 Clone the repository

```
git clone <your-repo-url>
cd inventory-locking-api
```

---

## 2 Start the application

```
docker-compose up --build
```

The application will start on:

```
http://localhost:8080
```

---

## 3 Verify Health Endpoint

```
GET /health
```

Response

```
{
 "status": "OK"
}
```

---

# API Endpoints

## Get Product

```
GET /api/products/{id}
```

Example

```
GET /api/products/1
```

Response

```
{
"id":1,
"name":"Super Widget",
"stock":100,
"version":1
}
```

---

## Reset Inventory

```
POST /api/products/reset
```

Response

```
{
"message":"Product inventory reset successfully."
}
```

---

# Pessimistic Locking

Endpoint

```
POST /api/orders/pessimistic
```

This method locks the database row using:

```
SELECT ... FOR UPDATE
```

Example Request

```
{
"productId":1,
"quantity":10,
"userId":"user1"
}
```

Example Response

```
{
"orderId":1,
"productId":1,
"quantityOrdered":10,
"stockRemaining":90
}
```

---

# Optimistic Locking

Endpoint

```
POST /api/orders/optimistic
```

This strategy checks the product **version column** before updating.

If another transaction modified the record, the request retries automatically.

Example Request

```
{
"productId":1,
"quantity":10,
"userId":"user2"
}
```

Example Response

```
{
"orderId":2,
"productId":1,
"quantityOrdered":10,
"stockRemaining":80,
"newVersion":2
}
```

---

# Get Order by ID

```
GET /api/orders/{orderId}
```

Example

```
GET /api/orders/1
```

---

# Order Statistics

```
GET /api/orders/stats
```

Example Response

```
{
"totalOrders":20,
"successfulOrders":10,
"failedOutOfStock":8,
"failedConflict":2
}
```

---

# Concurrency Testing

Run the test script:

```
./concurrent-test.sh pessimistic
```

or

```
./concurrent-test.sh optimistic
```

The script sends **20 concurrent requests**.

Example Output

```
{
 "totalOrders":20,
 "successfulOrders":10,
 "failedOutOfStock":10,
 "failedConflict":0
}
```

---

# Database Lock Monitoring

Run the lock monitor script:

```
./monitor-locks.sh
```

This script displays active PostgreSQL locks using:

```
pg_locks
```

---

# Screenshots

Screenshots demonstrating the working system are included in the **screenshots folder**.

Included screenshots:

* Docker containers running
* Health endpoint
* Get product API
* Reset inventory API
* Pessimistic order success
* Pessimistic out-of-stock response
* Optimistic order success
* Get order by ID
* Order statistics endpoint
* Concurrent test results
* Database lock monitoring

---

# Concurrency Strategy Comparison

| Feature           | Pessimistic Locking | Optimistic Locking |
| ----------------- | ------------------- | ------------------ |
| Locking           | Row lock            | No lock            |
| Conflict Handling | Prevents conflicts  | Detects conflicts  |
| Performance       | Lower concurrency   | Higher concurrency |
| Complexity        | Simple              | More complex       |

---

# Key Concepts Demonstrated

* Transaction management
* Row-level locking
* Optimistic concurrency control
* Retry mechanisms with exponential backoff
* REST API design
* Containerized microservice architecture

---

# Author

Poojasri

---

# Conclusion

This project demonstrates how different concurrency control mechanisms handle simultaneous order requests in a high-contention environment.

It highlights the trade-offs between pessimistic locking and optimistic locking in real-world distributed systems such as e-commerce platforms, booking systems, and financial applications.
