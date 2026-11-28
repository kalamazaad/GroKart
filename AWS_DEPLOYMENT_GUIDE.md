# GroKart Prime — End-to-End AWS Cloud Deployment Guide

This guide walks you through deploying the complete **GroKart Prime Microservices E-Commerce Stack** (PostgreSQL + 7 Spring Boot Microservices + React/Nginx Frontend) onto an **AWS EC2 (Ubuntu 24.04 LTS)** instance using **Docker Compose**.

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
               |                     |                     |
     +---------+---------+   +-------+-------+             |
     |   Order Service   |   | Inventory Svc |             |
     |   (Port: 8083)    |   | (Port: 8084)  |             |
     +---------+---------+   +-------+-------+             |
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

## 2. Prerequisites & AWS Instance Launch

### Step 2.1: Launch AWS EC2 Instance
1. Log in to the [AWS Management Console](https://console.aws.amazon.com/ec2/).
2. Navigate to **EC2** > **Instances** > **Launch an instance**.
3. Configure the following instance details:
   - **Name**: `GroKart-Production-Server`
   - **OS Image (AMI)**: `Ubuntu Server 24.04 LTS (HVM), SSD Volume Type` (64-bit x86)
   - **Instance Type**: 
     - Recommended: **`t3.medium`** (2 vCPU, 4 GiB Memory)
     - High Performance: **`t3.large`** (2 vCPU, 8 GiB Memory)
   - **Key Pair**: Select an existing key pair or create a new RSA `.pem` key pair (e.g. `grokart-key.pem`).
   - **Storage**: Set to **25 GiB gp3 SSD** (accommodates Docker images and caches).

### Step 2.2: Configure Security Group (Firewall Rules)
Under **Network Settings**, create a Security Group with the following inbound rules:

| Type | Protocol | Port Range | Source | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **SSH** | TCP | `22` | `My IP` (or `0.0.0.0/0`) | Remote SSH access |
| **HTTP** | TCP | `80` | `0.0.0.0/0` (Anywhere) | **GroKart Frontend Web Interface** |
| **Custom TCP** | TCP | `8080` | `0.0.0.0/0` | API Gateway (Direct testing) |
| **Custom TCP** | TCP | `9000` | `0.0.0.0/0` | Eureka Discovery Dashboard (Reviewer demo) |

4. Click **Launch Instance**.

---

## 3. Server Configuration & Docker Installation

### Step 3.1: Connect via SSH
From your local terminal (PowerShell, Terminal, or WSL):
```bash
# Mac/Linux permission fix:
chmod 400 grokart-key.pem

# SSH to EC2:
ssh -i "grokart-key.pem" ubuntu@<YOUR-EC2-PUBLIC-IP>
```

---

### Step 3.2: Configure 4GB Linux Swap Space *(Crucial Step)*
Running 7 Java microservices and PostgreSQL smoothly on a `t3.medium` (4GB RAM) requires a swap file to guarantee zero Out-Of-Memory (OOM) errors during build and startup:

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
Run the official automated Docker installation:

```bash
# Update repositories
sudo apt-get update && sudo apt-get install -y git curl wget ca-certificates

# Install Docker Engine
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add ubuntu user to docker group (run without sudo)
sudo usermod -aG docker ubuntu
newgrp docker

# Verify Docker and Compose versions
docker --version
docker compose version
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
Execute the Docker Compose orchestration:

```bash
docker compose up --build -d
```

> [!NOTE]
> During the first launch:
> 1. Multi-stage Docker builds will download base images (`maven:3-eclipse-temurin-25`, `node:20-alpine`, `nginx:alpine`).
> 2. All 7 Spring Boot JARs and the React Vite frontend bundle will compile.
> 3. PostgreSQL will automatically execute `docker/init.sql` to seed products, users, stock levels, and alert records.
> 4. Total first-time build takes approximately 3 to 5 minutes.

---

### Step 4.3: Monitor Container Startup Status
Check live container health:

```bash
docker compose ps
```

You will see 9 healthy/running containers:
```text
NAME                        IMAGE                         STATUS
grokart-postgres            postgres:16-alpine            Up (healthy)
grokart-eureka              grokart-eureka                Up (healthy)
grokart-userservice         grokart-userservice           Up
grokart-productservice      grokart-productservice        Up
grokart-orderservice        grokart-orderservice          Up
grokart-inventoryservice    grokart-inventoryservice      Up
grokart-notificationservice grokart-notificationservice   Up
grokart-gateway             grokart-gateway               Up
grokart-frontend            grokart-frontend              Up
```

To view live aggregated logs:
```bash
docker compose logs -f
```

---

## 5. Live Demonstration & Verification Walkthrough

Once running, access your public EC2 IP address in your browser:

### 1. Eureka Discovery Server Dashboard
- **URL**: `http://<YOUR-EC2-PUBLIC-IP>:9000`
- **Verification**: You will see all 5 microservices registered with status `UP (1)`:
  - `USERSERVICE`
  - `PRODUCTSERVICE`
  - `ORDERSERVICE`
  - `INVENTORYSERVICE`
  - `STOCKREFILLNOTIFICATIONSERVICE`

---

### 2. GroKart Prime Web Application
- **URL**: `http://<YOUR-EC2-PUBLIC-IP>`
- The application will load immediately over port 80.

#### Pre-Configured Demo Credentials (One-Click Login):
| Role | Email | Password | Pre-loaded Access |
| :--- | :--- | :--- | :--- |
| **Store Admin** | `admin@grokart.com` | `Admin@123` | Notification Center, Inventory Manager, Product Catalog CRUD, Order Management, User Admin |
| **Customer** | `rahul@grokart.com` | `Customer@123` | Browsing, Real-time Filters, Shopping Cart, Out-of-stock subscriptions, Order Receipts & Cancellation |

---

### 3. Reviewer Demonstration Highlights

1. **Stock Refill Notification Hub** (`Admin -> Stock Alerts`):
   - Review pre-loaded Low-Stock alerts (e.g. *Artisan Sourdough Loaf 500g*, *Organic Honey*).
   - Click **"Acknowledge PO"** to transition an alert to `RESOLVED`.
   - Click **"Simulate Stock Alert"** to generate live alerts on the fly to show reactive notification dispatching.
2. **Admin Warehouse Inventory** (`Admin -> Inventory`):
   - View stock capacity meters for all items.
   - Click **"+10 Quick Restock"** or **"+50 Bulk"** to immediately increase dark store inventory.
   - Open **"Manual Adjust"** to set exact quantities.
3. **Customer Checkout & Order Lifecycle**:
   - Log in as `rahul@grokart.com`.
   - Add items to the responsive Cart Drawer.
   - Click **"Place Order & Dispatch"** to submit order through Order Service (:8083) and deduct stock from Inventory (:8084).
   - Go to **My Orders** to inspect line-item breakdowns, invoice receipts, and test order cancellation.
4. **Out-of-Stock Subscription Flow**:
   - For items with 0 stock (e.g. *Organic Raw Wildflower Honey*), click **"Notify When Available"**.
   - The user's email is subscribed to the `stockrefillnotificationservice`.

---

## 6. Maintenance & Useful Operations

### Restarting the Entire Stack
```bash
docker compose restart
```

### Stopping the Stack
```bash
docker compose down
```

### Stopping Stack and Wiping Volume Data (Fresh Database Re-init)
```bash
docker compose down -v
docker compose up --build -d
```
