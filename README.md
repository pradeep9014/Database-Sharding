# PostgreSQL Database Sharding with NestJS & TypeORM

## 1. Project Overview

This project demonstrates horizontal database sharding using **NestJS, PostgreSQL, and TypeORM**.

We implement hash-based sharding using `customerId` as the shard key to distribute customer records and orders across multiple PostgreSQL databases.

Additionally, we implement a sequential Scatter-Gather strategy to retrieve orders using `orderId`, even when the customer ID is not available.

### Tech Stack

- NestJS
- PostgreSQL
- TypeORM
- TypeScript
- Node.js

## 2. Architecture Overview

The application currently uses two PostgreSQL shards.

| Shard | Database |
|---|---|
| Shard 1 | PostgreSQL Database 1 |
| Shard 2 | PostgreSQL Database 2 |

### Sharding Strategy

**Sharding Type:** Horizontal Sharding

**Sharding Algorithm:** Hash-Based Sharding

**Shard Key:** `customerId`

The shard is selected using the following formula:

```typescript
shardIndex = hash(customerId) % totalShards;
```

For two shards:

```typescript
shardIndex = hash(customerId) % 2;
```

The calculated shard index determines where the customer's data is stored.

### Example

| Customer ID | Hash Result | Shard |
|---|---:|---|
| C101 | 123 | Shard 1 |
| C102 | 456 | Shard 1 |
| C103 | 789 | Shard 2 |
| C104 | 222 | Shard 1 |


## 3. Database Connections

Multiple PostgreSQL connections are configured using named TypeORM DataSources.

Example:

```typescript
@InjectDataSource('shard1')
private readonly shard1: DataSource;

@InjectDataSource('shard2')
private readonly shard2: DataSource;
```

Each DataSource represents an independent PostgreSQL database connection.

## 4. Implemented Features

- [x] Multiple PostgreSQL database connections.
- [x] Horizontal database sharding.
- [x] Hash-based shard selection.
- [x] `customerId` as the shard key.
- [x] Customer-based data distribution.
- [x] TypeORM repository integration.
- [x] Fetch orders using `orderId` without knowing `customerId`.
- [x] Sequential Scatter-Gather search across shards.
- [x] Return order immediately when found.
- [x] Return 404 when the order is not found in either shard.

## 5. API Documentation

### Base URL

```text
http://localhost:3000
```

### API 1: Get Order By ID

Fetch an order using its `orderId` without providing the `customerId`.

**Endpoint**

```http
GET /orders/:orderId
```

**Full URL**

```http
GET http://localhost:3000/orders/{orderId}
```

**Example**

```http
GET http://localhost:3000/orders/550e8400-e29b-41d4-a716-446655440000
```

**Request Parameters**

| Parameter | Type | Required | Description |
|---|---|---|---|
| orderId | UUID | Yes | Unique order identifier |

**Execution Flow**

1. Receive the `orderId` from the request.
2. Search for the order in Shard 1.
3. If the order exists, return the result immediately.
4. If the order does not exist in Shard 1, search Shard 2.
5. If the order exists in Shard 2, return the result.
6. If the order does not exist in either shard, return 404.

**Successful Response — 200 OK**

```json
{
  "success": true,
  "message": "Order fetched successfully",
  "data": {
    "orderId": "550e8400-e29b-41d4-a716-446655440000",
    "customerId": "customer-101",
    "amount": 2500,
    "status": "COMPLETED"
  }
}
```

**Order Not Found — 404 Not Found**

```json
{
  "statusCode": 404,
  "message": "Order with ID 550e8400-e29b-41d4-a716-446655440000 not found",
  "error": "Not Found"
}
```

**Invalid UUID — 400 Bad Request**

```json
{
  "statusCode": 400,
  "message": "Validation failed (uuid is expected)",
  "error": "Bad Request"
}
```

**Database Connection Failure**

A database connection failure should be propagated as a server error rather than being treated as an order-not-found response.

## 6. Scatter-Gather Implementation

### Why Sequential Scatter-Gather?

Since the application uses `customerId` as the shard key, the application cannot directly determine the shard using only `orderId`.

Instead, it searches the available shards sequentially.

**Advantages:**

- No need to know the customer ID.
- No additional mapping database required.
- Stops searching once the order is found.
- Simple implementation.
- Supports the existing sharding architecture.

## 7. Database Indexing

To improve order lookup performance, create an index on `order_id` in each shard.

```sql
CREATE INDEX idx_orders_order_id
ON orders(order_id);
```

Execute this index creation on both PostgreSQL databases.

## 8. Project Structure

Example structure:

```text
src/
│
├── orders/
│   ├── entities/
│   │   └── order.entity.ts
│   ├── orders.controller.ts
│   ├── orders.service.ts
│   └── orders.module.ts
│
├── database/
│   └── database.module.ts
│
├── app.module.ts
└── main.ts
```

## 9. Testing with Postman

| Method | Endpoint | Description |
|---|---|---|
| GET | `http://localhost:3000/orders/:orderId` | Fetch order across shards |

### Test Scenarios

1. Order exists in Shard 1 — should return the order without querying Shard 2.
2. Order exists in Shard 2 — should query both shards and return the order.
3. Order does not exist in either shard — should return 404.
4. Shard 1 is unavailable — should return a database/server error.
5. Shard 2 is unavailable when Shard 1 has no match — should return a database/server error.
6. Invalid UUID — should return 400.

## 10. Future Improvements

Potential enhancements:

- Implement parallel Scatter-Gather querying.
- Introduce a centralized shard lookup directory.
- Add distributed transaction handling where required.
- Implement shard health monitoring.
- Add query timeouts and retry mechanisms.
- Implement dynamic shard management.
- Add pagination for cross-shard queries.
- Implement shard rebalancing when adding new databases.

## 11. CSV File Import Using Multer

The application supports CSV file uploads using **Multer** in NestJS.

Uploaded CSV files are stored locally on the server machine before further processing.

### Features

- CSV file upload using Multer.
- File handling using NestJS `FileInterceptor`.
- Local file storage.
- Uploaded files stored in the `uploads/` directory.
- CSV data can be parsed and processed for database insertion.

### API: Import CSV File

**Endpoint**

```http
POST /orders/import
```

**Full URL**

```text
http://localhost:3000/orders/import
```

**Request Content-Type**

```text
multipart/form-data
```

**Request Body**

| Key | Type | Required | Description |
|---|---|---|---|
| file | File | Yes | CSV file to upload |

### Example Request

Using Postman:

1. Select `POST` method.
2. Enter `http://localhost:3000/orders/upload-order`.
3. Navigate to Body → form-data.
4. Add a key named `file`.
5. Change its type to File.
6. Select the CSV file.
7. Click Send.

### Local File Storage

Uploaded CSV files are stored locally.

Example directory structure:

```text
project-root/
│
├── uploads/
│   ├── orders.csv
│   └── customers.csv
│
├── src/
│   ├── orders/
│   ├── database/
│   └── app.module.ts
│
└── package.json
```

### Example CSV Structure

```csv
orderId,customerId,amount,status
ORD001,C101,2500,COMPLETED
ORD002,C102,3500,PENDING
ORD003,C103,1500,IN_PROGRESS
```

### Processing Flow

1. Client uploads a CSV file.
2. NestJS receives the file through Multer.
3. Multer stores the file in the local `uploads/` directory.
4. The application can read and parse the CSV data.
5. Records can be routed to the appropriate PostgreSQL shard using the `customerId` hash-based sharding strategy.


## 11. Summary

This project demonstrates horizontal PostgreSQL database sharding using NestJS and TypeORM.

Customer data is distributed across multiple PostgreSQL databases using a hash-based sharding algorithm with `customerId` as the shard key.

For order retrieval, the application uses a sequential Scatter-Gather strategy that searches each shard using `orderId` and returns the matching record.

This approach allows the application to retrieve orders without requiring the customer ID or changing the existing shard distribution strategy.
