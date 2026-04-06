# FilmCraft Security Guidelines

## 🔐 Pre-Deployment Security Checklist

### A. Secrets Management

#### A1: Generate Secure Secrets
```bash
# Generate new production secrets
node backend/scripts/generate-secrets.js
```

**Required Secrets:**
- [ ] JWT_SECRET (min 32 characters)
- [ ] API_KEY (if using API key auth)
- [ ] ENCRYPTION_KEY (for sensitive data)
- [ ] Database password (MongoDB Atlas)

#### A2: Store Secrets Securely
Do NOT commit secrets to git. Use one of:
- **AWS Secrets Manager** (recommended for AWS deployments)
- **HashiCorp Vault** (enterprise solution)
- **Azure Key Vault** (for Azure deployments)
- **1Password/LastPass** (team password managers)
- **Environment variables** (on production servers only)

#### A3: Secret Rotation
- Rotate JWT_SECRET: Every 90 days
- Rotate API keys: Every 30 days
- Rotate database passwords: Every 90 days

### B. Database Security

#### B1: MongoDB Atlas Configuration
1. Create a dedicated database user (not admin)
2. Enable IP whitelist (restrict to server IPs)
3. Enable authentication
4. Use strong password (min 16 characters)
5. Enable SSL/TLS connections
6. Enable audit logging

```javascript
// Secure MongoDB URI format
mongodb+srv://username:password@cluster.mongodb.net/filmcraft?authSource=admin&tls=true&retryWrites=true&w=majority
```

#### B2: Database Backups
- [ ] Enable automated backups (daily minimum)
- [ ] Test backup restoration monthly
- [ ] Store backups in separate region
- [ ] Encrypt backup files
- [ ] Document recovery procedure

### C. API Security

#### C1: Authentication
- [x] JWT tokens (implemented)
- [x] Password hashing with bcryptjs (implemented)
- [ ] Consider adding API key authentication for server-to-server
- [ ] Implement token refresh mechanism

#### C2: Authorization
- [x] Role-based access control (RBAC) implemented
- [x] 9 filmmaker roles defined
- [ ] Implement resource-level permissions
- [ ] Audit sensitive operations

#### C3: Input Validation
- [x] express-validator implemented
- [x] Mongoose schema validation
- [ ] Add OWASP Top 10 validation rules
- [ ] Sanitize user inputs

#### C4: Rate Limiting
- [x] General rate limiter (100 req/15 min)
- [x] Auth rate limiter (5 login attempts/15 min)
- [ ] Per-user rate limiting for file uploads
- [ ] Implement CAPTCHA for failed auth attempts

### D. Network Security

#### D1: HTTPS/TLS
- [ ] Obtain SSL certificate (Let's Encrypt recommended)
- [ ] Enable HSTS header (configured in config)
- [ ] Redirect HTTP to HTTPS
- [ ] Use strong cipher suites (TLS 1.2+)

#### D2: CORS
Configured for production in `.env.production`:
```
CORS_ORIGIN=https://filmcraft.com,https://www.filmcraft.com
```

#### D3: Headers Security
- [x] Helmet.js implemented with CSP and HSTS
- [x] X-Frame-Options: DENY
- [x] X-Content-Type-Options: nosniff
- [x] X-XSS-Protection enabled

#### D4: DDoS Protection
Options:
- **Cloudflare** (recommended, free tier available)
- **AWS Shield** (if using AWS)
- **Akamai** (enterprise)
- Rate limiting (already implemented)

### E. Data Protection

#### E1: Encryption
- [ ] Encrypt passwords (✓ bcryptjs)
- [ ] Encrypt sensitive fields at rest
- [ ] Encrypt data in transit (TLS/HTTPS)
- [ ] Consider encrypting PII (personally identifiable information)

#### E2: Sensitive Data
- [ ] Never log passwords or tokens
- [ ] Mask sensitive data in logs
- [ ] Remove sensitive data from error messages
- [ ] Implement data retention policy

### F. Monitoring & Logging

#### F1: Error Tracking
Setup Sentry for error monitoring:
```bash
npm install @sentry/node
```

Configuration:
```javascript
// In server.ts
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: config.sentryDSN,
  environment: config.env,
  tracesSampleRate: config.isProduction ? 0.1 : 1.0,
});
```

#### F2: Access Logging
- [x] Morgan logging implemented
- [ ] Centralize logs (ELK stack, CloudWatch, etc.)
- [ ] Set log retention policy (30 days minimum)
- [ ] Monitor failed auth attempts
- [ ] Alert on suspicious patterns

#### F3: Monitoring Dashboards
Recommended services:
- **Datadog** (comprehensive APM)
- **New Relic** (application monitoring)
- **CloudWatch** (AWS)
- **Prometheus + Grafana** (self-hosted)

### G. Code Security

#### G1: Dependencies
```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix

# Schedule regular updates
npm update --save
```

#### G2: Code Review
- [ ] Peer review all production changes
- [ ] Use SAST tools (SonarQube, ESLint)
- [ ] Regular security audits quarterly

#### G3: TypeScript Strictness
- [x] Strict mode enabled
- [x] No implicit any
- [x] Strict null checks

### H. Deployment Security

#### H1: CI/CD Pipeline
```yaml
# Example GitHub Actions workflow
name: Production Deploy
on:
  push:
    branches: [main]

jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run npm audit
        run: npm audit --audit-level=moderate
      - name: Run SAST
        run: npm run lint
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run tests
        run: npm test
  deploy:
    needs: [security, test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy
        run: ./deploy.sh
```

#### H2: Secrets in CI/CD
- [ ] Use GitHub Secrets for API keys
- [ ] Never log secrets
- [ ] Rotate CI/CD tokens regularly
- [ ] Use dedicated deployment accounts

### I. Compliance & Auditing

#### I1: Data Privacy
- [ ] Implement GDPR compliance
- [ ] Privacy policy on website
- [ ] Data retention documentation
- [ ] User data export functionality
- [ ] Right to be forgotten (delete account)

#### I2: Audit Trail
- [ ] Log all admin actions
- [ ] Log sensitive data access
- [ ] Keep audit logs for 1 year
- [ ] Implement immutable audit logs

### J. Incident Response

#### J1: Security Incident Plan
- [ ] Defined incident response team
- [ ] Communication plan
- [ ] Data breach notification process
- [ ] Regular incident simulations

#### J2: Backup & Disaster Recovery
- [ ] Tested restore procedure
- [ ] Multi-region backups
- [ ] RTO: 1 hour (Recovery Time Objective)
- [ ] RPO: 1 hour (Recovery Point Objective)

## 🚨 Security Warnings

### DO NOT
- ❌ Store secrets in git
- ❌ Use default/weak passwords
- ❌ Disable security headers
- ❌ Ignore npm audit warnings
- ❌ Log sensitive data
- ❌ Use eval() or dynamic code execution
- ❌ Trust user input without validation
- ❌ Store backups in same region as production

### DO
- ✅ Use HTTPS everywhere
- ✅ Rotate secrets regularly
- ✅ Keep dependencies updated
- ✅ Validate all inputs
- ✅ Implement rate limiting
- ✅ Monitor and log everything
- ✅ Test security measures
- ✅ Document security procedures

## 📞 Reporting Security Issues

If you discover a security vulnerability:
1. **DO NOT** create a public GitHub issue
2. Email: security@filmcraft.com
3. Include: Description, affected versions, impact, proof of concept
4. Response time: 24-48 hours

## 📚 Additional Resources

- OWASP Top 10: https://owasp.org/www-project-top-ten/
- Node.js Security: https://nodejs.org/en/docs/guides/security/
- Express.js Security: https://expressjs.com/en/advanced/best-practice-security.html
- MongoDB Security: https://docs.mongodb.com/manual/security/
- Helmet.js: https://helmetjs.github.io/

---

**Last Updated**: April 6, 2026
**Version**: 1.0.0
**Status**: Production Ready
