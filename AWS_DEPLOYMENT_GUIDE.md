# GroKart Prime — End-to-End AWS Cloud Deployment Guide

This guide walks you through deploying the complete **GroKart Prime Microservices E-Commerce Stack** (PostgreSQL + 8 Spring Boot Microservices + React/Nginx Frontend) onto an **AWS EC2 (Ubuntu 24.04 LTS)** instance using **Docker Compose**.

---

## 1. System Architecture on AWS

```text
               +-------------------------------------------+
               |         Client Browser / Evaluator        |
               |         (http://<EC2-PUBLIC-IP>)          |
               +---------------------+---------------------+
                                     |
                                     | Port 80 (HTTP)
                                     v
                 +---------------------------------------+
                 |    Nginx Reverse Proxy / React SPA    |
                 |               (frontend)              |
                 +-------------------+-------------------+
                                     |
                                     | Reverse Proxies API calls
                                     v
                 +---------------------------------------+
                 |         Spring Cloud Gateway          |
                 |             (Port: 8080)              |
                 +----+--------------+--------------+----+
                      |              |              |
           Discovers  |              |              |  Discovers
           via Eureka |              |              |  via Eureka
                      v              v              v
     +-------------------+   +---------------+   +--------------------+
     |   User Service    |   | Product Serv. |   | Notification Serv. |
     |   (Port: 8081)    |   | (Port: 8082)  |   |   (Port: 8085)     |
     +---------+---------+   +-------+-------+   +---------+----------+
               |                     |                     |
     +---------+---------+   +-------+-------+   +---------+----------+
     |   Order Service   |   | Inventory Svc |   |    Cart Service    |
     |   (Port: 8083)    |   | (Port: 8084)  |   |    (Port: 8086)    |
     +---------+---------+   +-------+-------+   +---------+----------+
               |                     |                     |
               +----------+----------+---------------------+
                          |
                          v
         +----------------------------------+
         |      PostgreSQL 16 Database      |
         |  (Port: 5432, Database: grokart) |
         +----------------------------------+
```

---

## 2. Microservices Summary

| Service | Port | Description |
| :--- | :--- | :--- |
| **Eureka Server** | `9000` | Service Discovery & Registry |
| **API Gateway** | `8080` | Spring Cloud Gateway (Reverse routing) |
| **Frontend** | `80` | React Single Page App + Nginx Reverse Proxy |
| **User Service** | `8081` | Authentication, JWT Issuance, User Profiles |
| **Product Service** | `8082` | Product Catalog, Search & Filtering |
| **Order Service** | `8083` | Order Placement, Checkout & Cancellation |
| **Inventory Service** | `8084` | Dark-Store Stock Levels & Restocking |
| **Notification Service**| `8085` | Stock Refill & Low Inventory Alert Hub |
| **Cart Service** | `8086` | Persistent User Shopping Cart & Session Sync |
| **PostgreSQL** | `5432` | Shared Relational Database (`grokart`) |

---

## 3. Server Configuration & Docker Installation

### Step 3.1: Connect via SSH
From your local terminal:
```bash
ssh -i "grokart-key.pem" ubuntu@<YOUR-EC2-PUBLIC-IP>
```

---

### Step 3.2: Configure 4GB Linux Swap Space *(Crucial Step)*
```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

---

### Step 3.3: Install Docker & Docker Compose
```bash
sudo apt-get update && sudo apt-get install -y git curl wget ca-certificates
curl -fsSL https://get.docker.com -o get-docker.sh && sudo sh get-docker.sh
sudo usermod -aG docker ubuntu
newgrp docker
```

---

## 4. Clone Repository & Deploy Full Stack

### Step 4.1: Clone the GitHub Repository
```bash
git clone https://github.com/kalamazaad/GroKart.git
cd GroKart
```

---

### Step 4.2: Launch All Microservices with One Command
```bash
docker compose up --build -d
```

---

### Step 4.3: Monitor Container Startup Status
Check live container health:
```bash
docker compose ps
```

You will see 10 running containers:
```text
NAME                          STATUS
grokart-postgres              Up (healthy)
grokart-eureka                Up (healthy)
grokart-userservice           Up
grokart-productservice        Up
grokart-orderservice          Up
grokart-inventoryservice      Up
grokart-notificationservice   Up
grokart-cartservice           Up
grokart-gateway               Up
grokart-frontend              Up
```

---

## 5. Live Demonstration & Verification Walkthrough

Access your public EC2 IP in your browser:
* **Web Application:** `http://<YOUR-EC2-PUBLIC-IP>`
* **Eureka Discovery Dashboard:** `http://<YOUR-EC2-PUBLIC-IP>:9000`

### Pre-Configured Demo Credentials:
| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Store Admin** | `admin@grokart.com` | `Admin@123` | Notification Center, Inventory Manager, Product Catalog CRUD, Order Management, User Admin |
| **Customer** | `rahul@grokart.com` | `Customer@123` | Browsing, Real-time Filters, Persistent Cart, Out-of-stock subscriptions, Order Receipts |
