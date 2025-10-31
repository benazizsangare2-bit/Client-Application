package middleware

import (
	"fmt"
	"net/http"
	"os"
	"saving/database"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/joho/godotenv"
)

// Load .env file in this package
func init() {
	godotenv.Load()
}

// Use a different secret for client tokens
var clientJWTSecret = []byte(os.Getenv("CLIENT_JWT_SECRET"))

func ClientAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		fmt.Println(" ClientAuth - Using CLIENT_JWT_SECRET length:", len(clientJWTSecret))
		authHeader := c.GetHeader("Authorization")
		fmt.Printf(" Full Authorization header: '%s'\n", authHeader)
		fmt.Printf("Header length: %d\n", len(authHeader))
		fmt.Println("Authorization header present:", authHeader != "")

		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Missing Authorization header"})
			c.Abort()
			return
		}
		
		fmt.Println("Authorization header present:", authHeader != "")

		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Missing Authorization header"})
			c.Abort()
			return
		}

		// Expecting "Bearer <token>"
		tokenString := strings.TrimPrefix(authHeader, "Bearer ")
		fmt.Printf(" Extracted token string: '%s'\n", tokenString)
		fmt.Printf("Token length: %d\n", len(tokenString))
		if tokenString == authHeader {
			fmt.Println(" Bearer prefix not found in header")
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid Authorization header format"})
			c.Abort()
			return
		}

		fmt.Println(" Client token received, length:", len(tokenString))

		// Parse and verify token with CLIENT secret
		token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
			}
			return clientJWTSecret, nil // Use CLIENT secret, not admin secret
		})

		if err != nil {
			fmt.Println("Client token parse error:", err)
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			c.Abort()
			return
		}

		if !token.Valid {
			fmt.Println(" Client token is invalid")
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			c.Abort()
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			fmt.Println(" Invalid client token claims")
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
			c.Abort()
			return
		}

		// Check expiry
		if exp, ok := claims["exp"].(float64); ok && float64(time.Now().Unix()) > exp {
			fmt.Println(" Client token expired")
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Token expired"})
			c.Abort()
			return
		}

		// ✅ CRITICAL: Verify this is a CLIENT token (not admin)
		userType, exists := claims["user_type"].(string)
		if !exists || userType != "user" {
			fmt.Println(" Not a client token. User type:", userType)
			c.JSON(http.StatusForbidden, gin.H{"error": "Access denied. Client privileges required"})
			c.Abort()
			return
		}

		// ✅ CRITICAL: Verify device is still valid/verified
		userID, userIDExists := claims["user_id"].(string)
		deviceID, deviceIDExists := claims["device_id"].(string)
		
		if !userIDExists || !deviceIDExists {
			fmt.Println(" Missing user_id or device_id in token")
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
			c.Abort()
			return
		}

		// Check if device is still verified
		var isDeviceVerified bool
		err = database.DB.QueryRow(`
			SELECT is_verified FROM devices 
			WHERE user_id = $1 AND device_id = $2
		`, userID, deviceID).Scan(&isDeviceVerified)

		if err != nil || !isDeviceVerified {
			fmt.Println(" Device not verified or not found:", err)
			c.JSON(http.StatusForbidden, gin.H{
				"error": "Device verification required. Please contact admin.",
				"requires_verification": true,
			})
			c.Abort()
			return
		}

		// Check if user account is active
		var isUserActive bool
		err = database.DB.QueryRow(`
			SELECT is_active FROM users WHERE id = $1
		`, userID).Scan(&isUserActive)

		if err != nil || !isUserActive {
			fmt.Println(" User account inactive:", err)
			c.JSON(http.StatusForbidden, gin.H{"error": "Account deactivated. Please contact admin."})
			c.Abort()
			return
		}

		// Save client info in context
		c.Set("user_id", userID)
		c.Set("email", claims["email"])
		c.Set("user_type", "user")
		c.Set("device_id", deviceID)

		fmt.Println(" ClientAuth passed for:", claims["email"], "Device:", deviceID)
		c.Next()
	}
}