package controllers

import (
	"database/sql"
	"fmt"
	"net/http"
	"os"
	"saving/database"
	"saving/utils"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/joho/godotenv"
)

func init() {
	godotenv.Load()
}

// Client registration request
func Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if user already exists
	var existingUserID string
	err := database.DB.QueryRow(`
		SELECT id FROM users WHERE email = $1
	`, req.Email).Scan(&existingUserID)

	if err == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "User already exists"})
		return
	} else if err != sql.ErrNoRows {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Hash password with SHA-512
	passwordHash := utils.SHA512Hash(req.Password)

	// Create user (initially inactive until device verified)
	userID := uuid.New().String()
	_, err = database.DB.Exec(`
		INSERT INTO users (id, email, password_hash, full_name, phone_number, is_active, balance)
		VALUES ($1, $2, $3, $4, $5, false, 0.00)
	`, userID, req.Email, passwordHash, req.FullName, req.PhoneNumber)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
		return
	}

	// Register device (unverified initially)
	deviceID := uuid.New().String()
	_, err = database.DB.Exec(`
		INSERT INTO devices (id, user_id, device_id, device_name, is_verified)
		VALUES ($1, $2, $3, $4, false)
	`, deviceID, userID, req.DeviceID, req.DeviceName)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to register device"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Registration successful. Please wait for device verification.",
		"user_id": userID,
		"requires_verification": true,
	})
}


// Login handles client login requests
func Login(c *gin.Context) {
    var req LoginRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    fmt.Printf(" Login attempt - Email: %s, DeviceID: %s\n", req.Email, req.DeviceID)

    // Find user and verify password
    var user struct {
        ID           string
        Email        string
        PasswordHash string
        FullName     string
        IsActive     bool
        Balance      float64
    }

    err := database.DB.QueryRow(`
        SELECT id, email, password_hash, full_name, is_active, balance
        FROM users WHERE email = $1
    `, req.Email).Scan(&user.ID, &user.Email, &user.PasswordHash, &user.FullName, &user.IsActive, &user.Balance)

    if err != nil {
        if err == sql.ErrNoRows {
            fmt.Printf(" User not found: %s\n", req.Email)
            c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
        } else {
            fmt.Printf("Database error finding user: %v\n", err)
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
        }
        return
    }

    fmt.Printf(" User found: %s (ID: %s, Active: %t)\n", user.Email, user.ID, user.IsActive)

    // Verify password
    hashedInputPassword := utils.SHA512Hash(req.Password)
    if hashedInputPassword != user.PasswordHash {
        fmt.Printf(" Password mismatch for user: %s\n", user.Email)
        c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
        return
    }

    fmt.Printf(" Checking device - UserID: %s, DeviceID: %s\n", user.ID, req.DeviceID)

    // Check ALL devices for this user to see what's actually in DB
    rows, err := database.DB.Query(`
        SELECT device_id, device_name, is_verified 
        FROM devices WHERE user_id = $1
    `, user.ID)
    
    if err == nil {
        defer rows.Close()
        fmt.Printf(" All devices for user %s:\n", user.ID)
        for rows.Next() {
            var dbDeviceID, dbDeviceName string
            var dbIsVerified bool
            rows.Scan(&dbDeviceID, &dbDeviceName, &dbIsVerified)
            fmt.Printf("   - Device: %s, Name: %s, Verified: %t\n", dbDeviceID, dbDeviceName, dbIsVerified)
        }
    }

    // Check if device is registered and verified
    var isDeviceVerified bool
    var deviceID string
    err = database.DB.QueryRow(`
        SELECT id, is_verified FROM devices 
        WHERE user_id = $1 AND device_id = $2
    `, user.ID, req.DeviceID).Scan(&deviceID, &isDeviceVerified)

    if err != nil {
        if err == sql.ErrNoRows {
            fmt.Printf("Device not found - UserID: %s, DeviceID from request: %s\n", user.ID, req.DeviceID)
            fmt.Printf("No matching device found in database for this user\n")
            c.JSON(http.StatusForbidden, gin.H{
                "error": "Device not registered. Please contact admin.",
                "requires_verification": true,
            })
        } else {
            fmt.Printf(" Database error checking device: %v\n", err)
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
        }
        return
    }

    fmt.Printf(" Device found - ID: %s, Verified: %t\n", deviceID, isDeviceVerified)

    if !isDeviceVerified {
        fmt.Printf(" Device not verified - DeviceID: %s\n", deviceID)
        c.JSON(http.StatusForbidden, gin.H{
            "error": "Device pending verification. Please wait for admin approval.",
            "requires_verification": true,
        })
        return
    }

    if !user.IsActive {
        fmt.Printf(" User account inactive: %s\n", user.Email)
        c.JSON(http.StatusForbidden, gin.H{"error": "Account deactivated. Please contact admin."})
        return
    }

    // Generate JWT token for client
    token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
        "user_id":   user.ID,
        "email":     user.Email,
        "user_type": "user",
        "device_id": req.DeviceID,
        "exp":       time.Now().Add(24 * time.Hour).Unix(),
    })

    tokenString, err := token.SignedString([]byte(os.Getenv("CLIENT_JWT_SECRET")))
    if err != nil {
        fmt.Printf(" Failed to generate token: %v\n", err)
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
        return
    }

    fmt.Printf(" Login successful - User: %s, Device: %s\n", user.Email, req.DeviceID)
    
    c.JSON(http.StatusOK, gin.H{
        "message": "Login successful",
        "token":   tokenString,
        "user": gin.H{
            "id":        user.ID,
            "email":     user.Email,
            "full_name": user.FullName,
            "balance":   user.Balance,
        },
    })
}

// Deposit handles client deposit requests
func Deposit(c *gin.Context) {
	userID := c.GetString("user_id")
	
	var req DepositRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Start transaction
	tx, err := database.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}

	// Get current balance
	var currentBalance float64
	err = tx.QueryRow("SELECT balance FROM users WHERE id = $1 FOR UPDATE", userID).Scan(&currentBalance)
	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get user balance"})
		return
	}

	// Calculate new balance
	newBalance := currentBalance + req.Amount

	// Update user balance
	_, err = tx.Exec("UPDATE users SET balance = $1, updated_at = NOW() WHERE id = $2", newBalance, userID)
	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update balance"})
		return
	}

	// Create transaction record
	transactionID := uuid.New().String()
	_, err = tx.Exec(`
		INSERT INTO transactions (id, user_id, type, amount, balance_before, balance_after, description)
		VALUES ($1, $2, 'deposit', $3, $4, $5, $6)
	`, transactionID, userID, req.Amount, currentBalance, newBalance, req.Description)

	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to record transaction"})
		return
	}

	// Commit transaction
	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to complete deposit"})
		return
	}

	fmt.Printf(" Deposit successful - User: %s, Amount: $%.2f, New Balance: $%.2f\n", userID, req.Amount, newBalance)

	c.JSON(http.StatusOK, gin.H{
		"message": "Deposit successful",
		"transaction_id": transactionID,
		"amount": req.Amount,
		"new_balance": newBalance,
		"description": req.Description,
	})
}

func Withdraw(c *gin.Context) {
	userID := c.GetString("user_id")
	
	var req WithdrawRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Start transaction
	tx, err := database.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}

	// Get current balance
	var currentBalance float64
	err = tx.QueryRow("SELECT balance FROM users WHERE id = $1 FOR UPDATE", userID).Scan(&currentBalance)
	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get user balance"})
		return
	}

	// Check if sufficient balance
	if currentBalance < req.Amount {
		tx.Rollback()
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Insufficient balance",
			"current_balance": currentBalance,
			"requested_amount": req.Amount,
		})
		return
	}

	// Calculate new balance
	newBalance := currentBalance - req.Amount

	// Update user balance
	_, err = tx.Exec("UPDATE users SET balance = $1, updated_at = NOW() WHERE id = $2", newBalance, userID)
	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update balance"})
		return
	}

	// Create transaction record
	transactionID := uuid.New().String()
	_, err = tx.Exec(`
		INSERT INTO transactions (id, user_id, type, amount, balance_before, balance_after, description)
		VALUES ($1, $2, 'withdrawal', $3, $4, $5, $6)
	`, transactionID, userID, req.Amount, currentBalance, newBalance, req.Description)

	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to record transaction"})
		return
	}

	// Commit transaction
	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to complete withdrawal"})
		return
	}

	fmt.Printf(" Withdrawal successful - User: %s, Amount: $%.2f, New Balance: $%.2f\n", userID, req.Amount, newBalance)

	c.JSON(http.StatusOK, gin.H{
		"message": "Withdrawal successful",
		"transaction_id": transactionID,
		"amount": req.Amount,
		"new_balance": newBalance,
		"description": req.Description,
	})
}

// Get current balance
func GetBalance(c *gin.Context) {
	userID := c.GetString("user_id")
	
	var balance float64
	err := database.DB.QueryRow("SELECT balance FROM users WHERE id = $1", userID).Scan(&balance)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get balance"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"balance": balance,
		"user_id": userID,
	})
}