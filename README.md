# GroKart Logistics — Instant 10-Minute Grocery Fulfillment Platform

Microservices project for GroKart: identity, product catalog, cart/order
placement, and dark-store inventory as four loosely coupled services behind
one gateway, all sharing one PostgreSQL database, `freshcart_logistics`.

## Team Coordination & Responsibilities

| Contributor | GitHub Profile | Role | Assigned Microservices & Modules |
| :--- | :--- | :--- | :--- |
| **Abdul Kalam Azad** | [@kalamazaad](https://github.com/kalamazaad) | **Security & Infrastructure Lead** | `eurekaserver` (:9000), `gateway` (:8080), `userservice` (:8081), JWT Auth & System Architecture |
| **Manchikalapudi Nehru** | [@manchikalapudinehru](https://github.com/manchikalapudinehru) | **Catalog & Order Management Lead** | `productservice` (:8082), `orderservice` (:8083), Multi-item calculations & Unit/MockMvc tests |
| **Siddhartha** | [@Siddhartha2996](https://github.com/Siddhartha2996) | **Inventory & Notifications Lead** | `inventoryservice` (:8084), `stockrefillnotificationservice` (:8085), Frontend UI & API Contract tests |

## Architecture

```
                    ┌────────────────────┐
                    │   Eureka Server     │  (service registry)
                    │   localhost:9000    │
                    └─────────▲──────────┘
                              │ register / discover
        ┌─────────────────────┼─────────────────────┬─────────────────┐
        │                     │                     │                 │
┌───────┴──────┐      ┌───────┴──────┐      ┌───────┴──────┐  ┌───────┴──────┐
│ User Service │      │Product Service│     │ Order Service│─►│  Inventory   │
│    :8081     │      │    :8082      │◄────┤    :8083     │  │Service :8084 │
└──────────────┘      └──────────────┘      └──────────────┘  └──────────────┘
        ▲                     ▲                     ▲                 ▲
        └─────────────────────┴──────────┬──────────┴─────────────────┘
                                          │
                                ┌─────────┴─────────┐
                                │   API Gateway      │
                                │    :8080           │
                                └─────────┬──────────┘
                                          │
                                    Customer / Admin
```

* **api-gateway** — single entry point. Routes `/auth/**` + `/users/**`,
  `/products/**`, `/orders/**`, `/inventory/**` to the right service by its
  Eureka logical name (`lb://PRODUCT-SERVICE`, etc.), so calls automatically
  load-balance across every running instance of a service.
* **eureka-server** — service registry every other service registers with.
* **user-service** — registers customers/admins and issues JWTs (HS256)
  carrying `userId`, `email`, and `role`. Also exposes a small `/users`
  directory (ADMIN-only listing).
* **product-service** — owns the `product` table. Full CRUD for the catalog.
* **inventory-service** — owns the `inventory` table (one row per product,
  per the brief's `product_id` primary key). Tracks live `available_quantity`
  per dark store, separate from Product's catalog-level `stock_quantity`.
* **order-service** — owns `orders` (+ an `order_item` child table, added
  beyond the brief's literal schema so a single order can hold more than one
  product — see Notes below). Runs the checkout workflow: calls **Product
  Service** to price each line (Order → Product), calls **Inventory Service**
  to check and reserve stock (Order → Inventory), then saves the order.

Every service except User is an OAuth2 **resource server** that validates
the JWT locally using a shared HMAC secret (`jwt.secret` in each
`application.properties` — keep these identical across all five services).
User Service both *issues* tokens (`/auth/**`, public) and *consumes* them
for its own `/users/**` endpoints. The Gateway itself does not validate
tokens; it just routes and load-balances.

## Database setup

All services point at one Postgres database. Create it once:

```sql
CREATE DATABASE freshcart_logistics;
```

(No quoting needed this time — the name uses an underscore, not a hyphen.)

Every `application.properties` is already set to:

```
spring.datasource.url=jdbc:postgresql://localhost:5432/freshcart_logistics
spring.datasource.username=postgres
spring.datasource.password=Abdul@7890
```

`spring.jpa.hibernate.ddl-auto=update` means Hibernate creates the `users`,
`product`, `inventory`, `orders`, and `order_item` tables automatically the
first time each service starts.

If your Postgres username/password differ, update all four data-owning
`application.properties` files (user, product, order, inventory — gateway
and eureka don't touch the DB).

## Build & run order

From each service folder:

```bash
mvn clean install
```

Then start them **in this order** (each in its own terminal), giving each a
few seconds to register with Eureka before starting the next:

1. `eureka-server` → `mvn spring-boot:run` (check http://localhost:9000)
2. `product-service`
3. `inventory-service`
4. `order-service`
5. `user-service`
6. `api-gateway` (check http://localhost:9000 — all five should show as `UP`)

All client traffic goes through the gateway at `http://localhost:8080`.

## End-to-end test flow

```bash
# 1. Register an admin and a customer
curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Store Admin","email":"admin@freshcart.com","password":"pass123","role":"ADMIN"}'

curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Shopper","email":"jane@example.com","password":"pass123","role":"CUSTOMER"}'

# 2. Log in as admin, capture the token
ADMIN_TOKEN=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@freshcart.com","password":"pass123"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")

# 3. Create a product (Whole Milk, $3.49, catalog stock 100)
curl -X POST http://localhost:8080/products \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Whole Milk 1L","category":"Dairy","price":3.49,"stockQuantity":100}'
# -> note the productId returned (assume 1 below)

# 4. Initialize the dark-store inventory record for that product (50 on hand)
curl -X POST http://localhost:8080/inventory \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"productId":1,"availableQuantity":50}'

# 5. Log in as the customer
CUSTOMER_TOKEN=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"pass123"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")

# 6. Place an order for 3 units of product 1
curl -X POST http://localhost:8080/orders \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":1,"quantity":3}]}'
# -> Order Service calls Product Service for price, Inventory Service to
#    check + reserve stock, saves the order as PLACED, total = 3 x 3.49

# 7. Confirm inventory dropped from 50 to 47
curl http://localhost:8080/inventory/1 -H "Authorization: Bearer $CUSTOMER_TOKEN"

# 8. View your own order history
curl http://localhost:8080/orders/my -H "Authorization: Bearer $CUSTOMER_TOKEN"

# 9. Cancel the order and watch stock get released back to 50
curl -X POST http://localhost:8080/orders/1/cancel -H "Authorization: Bearer $CUSTOMER_TOKEN"
curl http://localhost:8080/inventory/1 -H "Authorization: Bearer $CUSTOMER_TOKEN"
```

## Load balancing / scaling out

Start a second instance of any service on a different port, e.g.:

```bash
mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=8092
```

It registers under the same Eureka application name (e.g. `PRODUCT-SERVICE`).
The Gateway's `lb://PRODUCT-SERVICE` route and Order Service's `@LoadBalanced
RestTemplate` will then round-robin requests across both instances with no
code changes — this is what handles FreshCart's "high-demand peak shopping
hours" requirement.

## Testing

Each service ships with `spring-boot-starter-*-test` dependencies. Add
`@SpringBootTest` / `@WebMvcTest` classes per service under
`src/test/java` as you build out coverage — a good starting set:
`OrderServiceTest` (mock `ProductClient`/`InventoryClient`, assert the
PLACED/FAILED branching), and a `@WebMvcTest` per controller asserting the
role-based 403s.

## Notes / things to adjust before a real deployment

* The JWT secret is a plain string in `application.properties` for all five
  services — for production, pull it from an environment variable or a
  secrets manager instead.
* Roles used throughout: `CUSTOMER`, `ADMIN`.
* An `order_item` table (order_id, product_id, quantity, price) was added
  beyond the brief's literal `Order` table so checkout can carry more than
  one product per order — a bare `order` table with a single `total_amount`
  and no line items can't represent a real cart.
* `Product.stock_quantity` and `Inventory.available_quantity` are
  intentionally separate, matching the brief's two distinct tables: the
  former is the catalog-level figure set when a product is created; the
  latter is the live, per-dark-store count that Order Service actually
  checks and decrements during checkout. They are not auto-synced — that's
  a reasonable next step if you want the catalog number to reflect live
  stock.
* `ddl-auto=update` is convenient for development; swap to a managed
  migration tool (Flyway/Liquibase) before production.

## Frontend (React + Vite + Tailwind CSS)

The frontend is located in the [`frontend`](file:///e:/SoaProject/frontend) directory. It provides a realistic, human-designed grocery fulfillment UI for both **Customers** and **Administrators**.

### Features
* **Role-Based Views**:
  * **Customer**: Browse catalog, category filters, live dark-store inventory availability, cart drawer with checkout, order history with instant order cancellation (which returns stock to dark store).
  * **Admin**: Master product catalog CRUD, dark-store live inventory management (adjust/restock/initialize), platform-wide customer orders overview, and user directory.
* **Authentication**: Seamless JWT-based login and registration with quick demo autofill pills for `admin@freshcart.com` and `jane@example.com`.
* **API Gateway Integration**: Routes directly via Vite proxy or `http://localhost:8080`, with live connection health monitoring.
* **Production Build**: Built with React 18, Vite 6, and Tailwind CSS with a clean, realistic grocery brand palette (no generic AI gradients or gimmicks).

### Running the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Connecting to Render Deployed Backend
Create or edit `frontend/.env`:
```env
VITE_API_BASE=https://<your-render-gateway-app>.onrender.com
```
Both local Vite dev server and production builds will route API traffic directly to your Render backend.
