# Security Policy — The GeoPacts

The GeoPacts takes the security of our journalism platform, newsroom CMS, readers' data, and infrastructure seriously. We welcome responsible disclosure of any security vulnerabilities identified by researchers and engineers.

---

## 1. Supported Versions

Security updates are applied directly to the active production deployment branches on Cloudflare Pages and Supabase.

| Version | Supported          |
| ------- | ------------------ |
| 2.x     | :white_check_mark: |
| < 2.0   | :x:                |

---

## 2. Reporting a Vulnerability

If you discover a potential vulnerability in The GeoPacts:

1. **Email us directly:** Send full details, reproduction steps, and proof-of-concept to **security@thegeopacts.com** or submit an inquiry via our [Secure Contact Page](https://geopacts.com/contact).
2. **Do not disclose publicly:** Please maintain coordinated vulnerability disclosure until we have triaged, verified, and deployed a fix.
3. **Response SLA:**
   - Initial acknowledgement: **Within 24 to 48 hours**.
   - Severity assessment & status update: **Within 72 hours**.
   - Remediation deployment: Prioritized by CVSS score (P0 vulnerabilities remediated within 24–72 hours).

---

## 3. Scope

### In-Scope:
- Stored or reflected Cross-Site Scripting (XSS).
- Server-Side Request Forgery (SSRF) and edge function exploitation.
- Authentication bypass, privilege escalation, or IDOR in the newsroom administration interface.
- Supabase Row Level Security (RLS) leaks allowing unauthorized reads of draft articles or administrative records.
- Rate limiting or brute force bypasses.

### Out-of-Scope:
- Distributed Denial of Service (DDoS) against Cloudflare edge infrastructure.
- Social engineering, phishing, or physical attacks against newsroom staff.
- Self-XSS requiring manual developer console execution.
- Missing HTTP flags on non-sensitive third-party tracking scripts.

---

## 4. Responsible Disclosure Commitment

We pledge to:
- Acknowledge receipt of your vulnerability report promptly.
- Not pursue legal action against researchers acting in good faith according to this policy.
- Credit researchers in our public acknowledgments (with permission) once the patch is published.
