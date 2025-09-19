# API Documentation

## Authentication Endpoints

### POST /api/auth/login
Login with email and password.

**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "token": "string",
  "user": {
    "id": "string",
    "email": "string",
    "role": "string"
  }
}
```

### POST /api/auth/register
Register new user.

**Request Body:**
```json
{
  "email": "string",
  "password": "string",
  "name": "string"
}
```

## Product Endpoints

### GET /api/products
Get list of products with pagination.

**Query Parameters:**
- page (number): Page number
- limit (number): Items per page
- category (string): Filter by category
- search (string): Search term

### POST /api/products
Create new product listing.

**Headers:**
- Authorization: Bearer token

**Request Body:**
```json
{
  "title": "string",
  "description": "string",
  "price": "number",
  "images": "string[]",
  "category": "string"
}
```

## Chat Endpoints

### GET /api/chats
Get user's chat list.

### POST /api/chats/message
Send new message.

**Headers:**
- Authorization: Bearer token

**Request Body:**
```json
{
  "chatId": "string",
  "message": "string"
}
```
