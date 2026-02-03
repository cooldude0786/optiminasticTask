# API Documentation

## Wallet Debit API

### Overview
The Wallet Debit API endpoint allows administrators to debit funds from a user's wallet. This endpoint implements atomic transactions to ensure data consistency and prevent partial updates.

### Endpoint
```
POST /api/admin/wallet/debit
```

### Description
This endpoint debits a specified amount from a user's wallet. It performs validation to ensure the user has sufficient balance before executing the transaction. The operation is wrapped in a database transaction to ensure atomicity - either all operations succeed or none do.

### Request Format
- **Method**: POST
- **Content-Type**: application/json
- **Authentication**: Requires admin privileges (typically via authentication token in headers)

### Request Body
```json
{
  "client_id": "string",
  "amount": "number"
}
```

#### Parameters
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| client_id | string | Yes | Unique identifier of the client whose wallet will be debited |
| amount | number | Yes | Amount to debit from the wallet (must be positive) |

### Sample API Requests

#### Valid Request
```bash
curl -X POST http://localhost:3000/api/admin/wallet/debit \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "user123",
    "amount": 50.00
  }'
```

#### Invalid Request - Negative Amount
```bash
curl -X POST http://localhost:3000/api/admin/wallet/debit \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "user123",
    "amount": -10.00
  }'
```

#### Invalid Request - Missing Fields
```bash
curl -X POST http://localhost:3000/api/admin/wallet/debit \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "user123"
  }'
```

#### Invalid Request - Insufficient Balance
```bash
curl -X POST http://localhost:3000/api/admin/wallet/debit \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "user123",
    "amount": 999999.00
  }'
```

### Response Format

#### Success Response
```
Status: 200 OK
```
```json
{
  "message": "Wallet debited successfully"
}
```

#### Error Responses
```
Status: 400 Bad Request
```
```json
{
  "error": "Invalid client_id or amount"
}
```

```
Status: 400 Bad Request
```
```json
{
  "error": "Insufficient balance"
}
```

```
Status: 404 Not Found
```
```json
{
  "error": "Wallet not found"
}
```

```
Status: 500 Internal Server Error
```
```json
{
  "error": "Internal server error"
}
```

### Transaction Rollback Feature

The debit operation implements a robust transaction rollback mechanism using Prisma's `$transaction()` function:

1. **Atomic Operations**: All database operations within the transaction are treated as a single unit
2. **Automatic Rollback**: If any operation fails (e.g., insufficient balance, wallet not found), the entire transaction is rolled back automatically
3. **Consistency Guarantee**: Either all operations succeed, or the database remains in its original state

#### Transaction Steps
1. Retrieve the wallet record for the specified client
2. Validate that the wallet exists
3. Check that the wallet has sufficient balance for the debit operation
4. Update the wallet balance by decrementing the specified amount
5. Create a ledger entry recording the debit transaction

If any of these steps fail, the entire transaction is rolled back, ensuring data consistency.

### Security Considerations

1. **Admin Access Only**: This endpoint should only be accessible to authenticated administrators
2. **Input Validation**: The endpoint validates that `client_id` exists and `amount` is a positive number
3. **Balance Verification**: The system checks for sufficient balance before executing the debit operation
4. **Rate Limiting**: Consider implementing rate limiting to prevent abuse
5. **Audit Trail**: All debit operations are recorded in the ledger for audit purposes
6. **Parameter Consistency**: Note that the request body uses `client_id` while the database field is `clientId`; ensure proper mapping is handled in the application layer

### Error Handling

- **Validation Errors**: Invalid input parameters return a 400 status with descriptive error messages
- **Business Logic Errors**: Insufficient balance returns a 400 status with a specific error message
- **System Errors**: Unexpected errors return a 500 status with a generic error message to prevent information disclosure

### Dependencies

- Prisma ORM for database operations
- Decimal.js (or similar) for precise financial calculations
- A wallet table with fields: `clientId`, `balance`
- A ledger table for transaction history

## Wallet Credit API

### Overview
The Wallet Credit API endpoint allows administrators to credit funds to a user's wallet. This endpoint implements atomic transactions to ensure data consistency and prevent partial updates.

### Endpoint
```
POST /api/admin/wallet/credit
```

### Description
This endpoint credits a specified amount to a user's wallet. It performs validation to ensure the user exists before executing the transaction. The operation is wrapped in a database transaction to ensure atomicity - either all operations succeed or none do.

### Request Format
- **Method**: POST
- **Content-Type**: application/json
- **Authentication**: Requires admin privileges (typically via authentication token in headers)

### Request Body
```json
{
  "client_id": "string",
  "amount": "number"
}
```

#### Parameters
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| client_id | string | Yes | Unique identifier of the client whose wallet will be credited |
| amount | number | Yes | Amount to credit to the wallet (must be positive) |

### Sample API Requests

#### Valid Request
```bash
curl -X POST http://localhost:3000/api/admin/wallet/credit \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "user123",
    "amount": 100.00
  }'
```

#### Invalid Request - Negative Amount
```bash
curl -X POST http://localhost:3000/api/admin/wallet/credit \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "user123",
    "amount": -10.00
  }'
```

#### Invalid Request - Missing Fields
```bash
curl -X POST http://localhost:3000/api/admin/wallet/credit \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "user123"
  }'
```

### Response Format

#### Success Response
```
Status: 200 OK
```
```json
{
  "message": "Wallet credited successfully"
}
```

#### Error Responses
```
Status: 400 Bad Request
```
```json
{
  "error": "Invalid client_id or amount"
}
```

```
Status: 404 Not Found
```
```json
{
  "error": "Wallet not found"
}
```

```
Status: 500 Internal Server Error
```
```json
{
  "error": "Internal server error"
}
```

### Transaction Rollback Feature

The credit operation implements a robust transaction rollback mechanism using Prisma's `$transaction()` function:

1. **Atomic Operations**: All database operations within the transaction are treated as a single unit
2. **Automatic Rollback**: If any operation fails (e.g., wallet not found), the entire transaction is rolled back automatically
3. **Consistency Guarantee**: Either all operations succeed, or the database remains in its original state

#### Transaction Steps
1. Retrieve the wallet record for the specified client
2. Validate that the wallet exists
3. Update the wallet balance by incrementing the specified amount
4. Create a ledger entry recording the credit transaction

If any of these steps fail, the entire transaction is rolled back, ensuring data consistency.

### Security Considerations

1. **Admin Access Only**: This endpoint should only be accessible to authenticated administrators
2. **Input Validation**: The endpoint validates that `client_id` exists and `amount` is a positive number
3. **Rate Limiting**: Consider implementing rate limiting to prevent abuse
4. **Audit Trail**: All credit operations are recorded in the ledger for audit purposes
5. **Parameter Consistency**: Note that the request body uses `client_id` while the database field is `clientId`; ensure proper mapping is handled in the application layer

### Error Handling

- **Validation Errors**: Invalid input parameters return a 400 status with descriptive error messages
- **Business Logic Errors**: Wallet not found returns a 404 status with a specific error message
- **System Errors**: Unexpected errors return a 500 status with a generic error message to prevent information disclosure

### Dependencies

- Prisma ORM for database operations
- Decimal.js (or similar) for precise financial calculations
- A wallet table with fields: `clientId`, `balance`
- A ledger table for transaction history

## Wallet Balance API

### Overview
The Wallet Balance API endpoint allows users to retrieve their current wallet balance.

### Endpoint
```
GET /api/wallet
```

### Description
This endpoint retrieves the current balance of a user's wallet. It requires the client ID to be passed in the request headers for authentication.

### Request Format
- **Method**: GET
- **Authentication**: Requires client-id header for identification

### Headers
| Header | Type | Required | Description |
|--------|------|----------|-------------|
| client-id | string | Yes | Unique identifier of the client whose wallet balance is requested |

### Sample API Requests

#### Valid Request
```bash
curl -X GET http://localhost:3000/api/wallet \
  -H "client-id: user123"
```

#### Invalid Request - Missing Header
```bash
curl -X GET http://localhost:3000/api/wallet
```

### Response Format

#### Success Response
```
Status: 200 OK
```
```json
{
  "balance": 150.50
}
```

#### Error Responses
```
Status: 400 Bad Request
```
```json
{
  "error": "Missing client-id header"
}
```

```
Status: 404 Not Found
```
```json
{
  "error": "Wallet not found"
}
```

```
Status: 500 Internal Server Error
```
```json
{
  "error": "Failed to fetch wallet balance"
}
```

### Security Considerations

1. **Authentication Required**: The client-id header must be present and valid
2. **Authorization**: Users can only access their own wallet balance
3. **Header Validation**: The endpoint validates that the client-id header is present
4. **Privacy Protection**: Only the balance is returned, no other sensitive information

### Error Handling

- **Missing Header**: Returns 400 status with descriptive error message
- **Wallet Not Found**: Returns 404 status when no wallet exists for the provided client ID
- **System Errors**: Returns 500 status with generic error message to prevent information disclosure