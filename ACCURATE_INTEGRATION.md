# Accurate.id API Integration Guide

This guide explains how the Koperasi Pegawai application integrates with Accurate.id for employee data, loan history, and financial transactions.

## Overview

The integration provides:

1. **Employee Data Sync**: Fetch employee profiles from Accurate.id
2. **Loan History**: Retrieve journal vouchers for different loan types
3. **Transaction Posting**: Post approved loans as journal vouchers to Accurate.id
4. **Real-time Validation**: Validate employee emails against Accurate.id data
5. **Audit Logging**: Track all API interactions for compliance

## Configuration

### Required Environment Variables

```env
# Accurate.id API Configuration
ACCURATE_CLIENT_ID=your_accurate_client_id
ACCURATE_CLIENT_SECRET=your_accurate_client_secret
ACCURATE_DATABASE_ID=your_accurate_database_id

# Bank Configuration for Loan Disbursements
BANK_MANDIRI_ACCOUNT_NUMBER=123456789
```

### Getting Accurate.id Credentials

1. Go to [Accurate.id Developer Portal](https://account.accurate.id/oauth/authorize)
2. Create a new application
3. Note down your Client ID and Client Secret
4. Get your Database ID from your Accurate.id account settings

## API Endpoints

### Employee Management

#### Fetch All Employees
```
GET /api/accurate/employees
```

#### Validate Employee Email
```
GET /api/accurate/employees?validate=true&email=user@company.com
```

#### Get Specific Employee
```
GET /api/accurate/employees?email=user@company.com
```

#### Sync Employees to Local Database
```
GET /api/accurate/employees?sync=true
```

#### Create/Update Employee Profile
```
POST /api/accurate/employees
Content-Type: application/json

{
  "email": "user@company.com",
  "employeeId": "EMP001",
  "role": "MEMBER"
}
```

### Loan Management

#### Get Loan History
```
GET /api/accurate/loans?action=history&employeeName=John Doe
```

#### Get Loan History by Type
```
GET /api/accurate/loans?action=history&employeeName=John Doe&loanType=REGULAR
```

#### Calculate Loan Simulation
```
GET /api/accurate/loans?action=simulate&amount=10000000&tenureMonths=12&interestRate=0.12
```

#### Post Approved Loan to Accurate.id
```
POST /api/accurate/loans
Content-Type: application/json

{
  "loanApplicationId": "uuid",
  "employeeName": "John Doe",
  "employeeId": "EMP001",
  "loanType": "REGULAR",
  "amount": 10000000,
  "description": "Pinjaman regular untuk keperluan pribadi"
}
```

### Sync Management

#### Get Sync Status
```
GET /api/accurate/sync
```

#### Trigger Sync Operation
```
POST /api/accurate/sync
Content-Type: application/json

{
  "type": "employees",
  "force": false
}
```

#### Clear Old Sync Logs
```
DELETE /api/accurate/sync?days=30
```

### Testing & Diagnostics

#### Run All Tests
```
GET /api/accurate/test
```

#### Run Specific Test
```
GET /api/accurate/test?testType=connectivity
GET /api/accurate/test?testType=employees&testEmail=user@company.com
```

#### Test Loan Posting
```
POST /api/accurate/test
Content-Type: application/json

{
  "testType": "loan-posting",
  "loanTestData": {
    "employeeName": "John Doe",
    "employeeId": "EMP001",
    "loanType": "REGULAR",
    "amount": 10000
  }
}
```

## Loan Type COA Mapping

The system uses specific Chart of Accounts (COA) codes for different loan types:

| Loan Type | COA Code | Description |
|-----------|----------|-------------|
| REGULAR   | 110304   | Pinjaman Regular |
| SPECIAL   | 110305   | Pinjaman Khusus |
| GOODS     | 110306   | Pinjaman Barang |
| TRAVEL    | 110307   | Pinjaman Travel |

**Bank Account**: 123456789 (Bank Mandiri Koperasi)

## Error Handling

### Common Error Codes

- `401`: Authentication failed
- `404`: Resource not found
- `400`: Invalid input parameters
- `500`: Internal server error

### Error Response Format

```json
{
  "error": "Error message",
  "details": "Additional error details"
}
```

### Retry Logic

The API client automatically retries failed requests with exponential backoff:

- Max retries: 3
- Initial delay: 1 second
- Backoff factor: 2

## Caching Strategy

### Cache Configuration

- **Employee Data**: 60 minutes
- **Journal Vouchers**: 30 minutes
- **Sync Logs**: Real-time (no caching)

### Cache Keys

Cache keys are generated using MD5 hashes of request parameters to ensure uniqueness.

### Cache Invalidation

Cache is automatically invalidated when:
- Token expires and re-authentication occurs
- Explicit sync operations are triggered
- Error responses are received

## Security Considerations

### Authentication

- OAuth 2.0 with client credentials flow
- Automatic token refresh
- Secure storage of credentials in environment variables

### Data Validation

- Input validation using Zod schemas
- Email validation against Accurate.id employee database
- Role-based access control through Supabase RLS

### Audit Trail

All API interactions are logged to the `accurate_sync_logs` table with:

- Operation type
- Request/response data
- Status and error messages
- Timestamps

## Performance Optimization

### Rate Limiting

The API client implements rate limiting to avoid hitting Accurate.id limits:

- 60 requests per minute maximum
- Automatic delays when limits are approached

### Batch Operations

- Employee sync processes up to 1000 records per batch
- Journal voucher fetching with pagination support
- Bulk operations where supported by Accurate.id API

### Connection Pooling

HTTP connections are reused through Axios instance pooling.

## Monitoring & Maintenance

### Health Checks

Use the test endpoints to monitor integration health:

```bash
# Check connectivity
curl "http://localhost:3000/api/accurate/test?testType=connectivity"

# Full health check
curl "http://localhost:3000/api/accurate/test"
```

### Log Analysis

Monitor sync logs for issues:

```sql
-- Recent failures
SELECT * FROM accurate_sync_logs
WHERE status = 'FAILED'
ORDER BY created_at DESC
LIMIT 10;

-- Success rate by operation
SELECT
  operation,
  COUNT(*) as total,
  COUNT(CASE WHEN status = 'SUCCESS' THEN 1 END) as successful,
  ROUND(
    COUNT(CASE WHEN status = 'SUCCESS' THEN 1 END) * 100.0 / COUNT(*),
    2
  ) as success_rate
FROM accurate_sync_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY operation;
```

### Scheduled Maintenance

Set up automated sync operations:

```bash
# Daily employee sync
0 8 * * * curl -X POST "http://localhost:3000/api/accurate/sync" \
  -H "Content-Type: application/json" \
  -d '{"type":"employees"}'

# Weekly log cleanup
0 2 * * 0 curl -X DELETE "http://localhost:3000/api/accurate/sync?days=7"
```

## Troubleshooting

### Common Issues

1. **Authentication Failed**
   - Check environment variables
   - Verify client credentials
   - Ensure database ID is correct

2. **Employee Not Found**
   - Confirm employee is active in Accurate.id
   - Check email spelling
   - Verify employee has required permissions

3. **Journal Voucher Posting Failed**
   - Verify COA codes exist
   - Check bank account configuration
   - Ensure user has posting permissions

4. **Sync Performance Issues**
   - Check cache hit rates
   - Monitor API response times
   - Consider adjusting cache TTL

### Debug Mode

Enable debug logging by setting:

```env
DEBUG=accurate-api
```

This will log detailed API requests and responses.

## Integration Examples

### JavaScript/TypeScript

```typescript
import { accurateAPI } from '@/lib/accurate'

// Fetch employees
const employees = await accurateAPI.fetchEmployees()

// Get loan history
const history = await accurateAPI.getEmployeeLoanHistory('John Doe')

// Post loan voucher
const result = await accurateAPI.postLoanVoucher({
  employeeName: 'John Doe',
  employeeId: 'EMP001',
  loanType: 'REGULAR',
  amount: 10000000,
  description: 'Pinjaman regular',
  referenceNumber: 'REF-001'
})
```

### cURL

```bash
# Validate employee
curl -G "http://localhost:3000/api/accurate/employees" \
  -d "validate=true" \
  -d "email=user@company.com"

# Get loan simulation
curl -G "http://localhost:3000/api/accurate/loans" \
  -d "action=simulate" \
  -d "amount=10000000" \
  -d "tenureMonths=12"
```

## References

- [Accurate.id API Documentation](https://account.accurate.id/open-api/json.do)
- [Accurate.id GitHub Examples](https://github.com/aol-integration)
- [Supabase Documentation](https://supabase.com/docs)

For additional support, refer to the integration test suite at `/api/accurate/test`.