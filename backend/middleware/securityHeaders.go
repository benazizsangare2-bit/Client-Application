package middleware

import (
	"strings"

	"github.com/gin-gonic/gin"
)

// SecurityHeaders adds common secure HTTP headers to all responses.
// HSTS is only added when the request is served over HTTPS (or X-Forwarded-Proto indicates https).
func SecurityHeaders() gin.HandlerFunc {
	return func(c *gin.Context) {
		// MIME sniffing protection
		c.Header("X-Content-Type-Options", "nosniff")
		// Clickjacking protection
		c.Header("X-Frame-Options", "DENY")
		// Cross-site scripting basic protection via CSP (safe default, tune as needed)
		c.Header("Content-Security-Policy", strings.Join([]string{
			"default-src 'none'",
			"base-uri 'none'",
			"frame-ancestors 'none'",
			"form-action 'self'",
			"img-src 'self' data:",
			"script-src 'self'",
			"style-src 'self'",
			"connect-src 'self'",
		}, "; "))
		// Limit referrer leakage
		c.Header("Referrer-Policy", "no-referrer")
		// Lock down powerful features
		c.Header("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
		// Cross-domain policies
		c.Header("X-Permitted-Cross-Domain-Policies", "none")

		// Add HSTS only for HTTPS requests
		if isHTTPS(c) {
			c.Header("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload")
		}

		c.Next()
	}
}

func isHTTPS(c *gin.Context) bool {
	if c.Request.TLS != nil {
		return true
	}
	proto := c.GetHeader("X-Forwarded-Proto")
	return strings.EqualFold(proto, "https")
}


