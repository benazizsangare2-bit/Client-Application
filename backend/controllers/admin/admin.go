package controllers

import (
	"database/sql"
	"fmt"
	"net/http"
	"os"

	"saving/database"
	"saving/utils"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/joho/godotenv"
)


func init() {
	godotenv.Load()
}


// AdminRegister handles admin registration
func AdminRegister(c *gin.Context) {
    var req struct {
        Email    string `json:"email" binding:"required,email"`
        Password string `json:"password" binding:"required,min=6"`
        FullName string `json:"full_name" binding:"required"`
    }
    
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // Check if admin already exists
    var existingAdmin Admin
    err := database.DB.QueryRow(`
        SELECT id FROM admins WHERE email = $1 AND is_active = TRUE
    `, req.Email).Scan(&existingAdmin.ID)

    if err == nil {
        c.JSON(http.StatusConflict, gin.H{"error": "Admin with this email already exists"})
        return
    } else if err != sql.ErrNoRows {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
        return
    }

    // Hash password with SHA-512
    passwordHash := utils.SHA512Hash(req.Password)

    // Create admin
    var adminID string
    err = database.DB.QueryRow(`
        INSERT INTO admins (email, password_hash, full_name)
        VALUES ($1, $2, $3)
        RETURNING id
    `, req.Email, passwordHash, req.FullName).Scan(&adminID)

    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create admin"})
        return
    }

    c.JSON(http.StatusCreated, gin.H{
        "message": "Admin registered successfully",
        "admin_id": adminID,
    })
}

// AdminLogin handles admin authentication
func AdminLogin(c *gin.Context) {
    var req struct {
        Email    string `json:"email" binding:"required,email"`
        Password string `json:"password" binding:"required"`
    }
    
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // Find admin by EMAIL (not username)
    var admin Admin
    err := database.DB.QueryRow(`
        SELECT id, email, password_hash, full_name, is_active, created_at
        FROM admins 
        WHERE email = $1 AND is_active = TRUE
    `, req.Email).Scan(
        &admin.ID, &admin.Email, &admin.PasswordHash,
        &admin.FullName, &admin.IsActive, &admin.CreatedAt,
    )

    if err != nil {
        if err == sql.ErrNoRows {
            c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
        } else {
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
        }
        return
    }

    // Verify password using SHA-512 comparison
    hashedInputPassword := utils.SHA512Hash(req.Password)
    if hashedInputPassword != admin.PasswordHash {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
        return
    }

    // Generate JWT token with user_type = "admin"
    token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
        "admin_id":  admin.ID,
        "email":     admin.Email,
        "user_type": "admin", // Critical for middleware differentiation
        "exp":       time.Now().Add(24 * time.Hour).Unix(),
    })

   // Use the same approach
	secret := os.Getenv("ADMIN_JWT_SECRET")
	tokenString, err := token.SignedString([]byte(secret))
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "message": "Login successful",
        "token":   tokenString,
        "admin": gin.H{
            "id":        admin.ID,
            "email":     admin.Email,
            "full_name": admin.FullName,
            "created_at": admin.CreatedAt,
        },
    })
}

// List and display all users
func GetAllUsers(c *gin.Context) {
    // Get pagination parameters
    page := c.DefaultQuery("page", "1")
    limit := c.DefaultQuery("limit", "10")
    search := c.Query("search")

    pageInt, _ := strconv.Atoi(page)
    limitInt, _ := strconv.Atoi(limit)
    offset := (pageInt - 1) * limitInt

    var users []UserWithDevice
    var err error
    var totalCount int

    // Get users with device verification status - SHOW ALL USERS
    if search != "" {
        searchParam := "%" + search + "%"
        query := `
            SELECT 
                u.id, u.email, u.full_name, u.phone_number, 
                u.balance, u.is_active, u.created_at, u.updated_at,
                EXISTS(
                    SELECT 1 FROM devices d 
                    WHERE d.user_id = u.id AND d.is_verified = true
                ) as has_verified_device
            FROM users u
            WHERE u.full_name ILIKE $1 OR u.email ILIKE $1
            ORDER BY u.created_at DESC 
            LIMIT $2 OFFSET $3
        `
        
        rows, err := database.DB.Query(query, searchParam, limitInt, offset)
        if err != nil {
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch users"})
            return
        }
        defer rows.Close()

        for rows.Next() {
            var user UserWithDevice
            err := rows.Scan(
                &user.ID, &user.Email, &user.FullName, &user.PhoneNumber,
                &user.Balance, &user.IsActive, &user.CreatedAt, &user.UpdatedAt,
                &user.HasVerifiedDevice,
            )
            if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan user"})
                return
            }
            users = append(users, user)
        }

        // Get total count with search
        err = database.DB.QueryRow(`
            SELECT COUNT(*) FROM users 
            WHERE full_name ILIKE $1 OR email ILIKE $1
        `, searchParam).Scan(&totalCount)

    } else {
        query := `
            SELECT 
                u.id, u.email, u.full_name, u.phone_number, 
                u.balance, u.is_active, u.created_at, u.updated_at,
                EXISTS(
                    SELECT 1 FROM devices d 
                    WHERE d.user_id = u.id AND d.is_verified = true
                ) as has_verified_device
            FROM users u
            ORDER BY u.created_at DESC 
            LIMIT $1 OFFSET $2
        `
        
        rows, err := database.DB.Query(query, limitInt, offset)
        if err != nil {
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch users"})
            return
        }
        defer rows.Close()

        for rows.Next() {
            var user UserWithDevice
            err := rows.Scan(
                &user.ID, &user.Email, &user.FullName, &user.PhoneNumber,
                &user.Balance, &user.IsActive, &user.CreatedAt, &user.UpdatedAt,
                &user.HasVerifiedDevice,
            )
            if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan user"})
                return
            }
            users = append(users, user)
        }

        // Get total count without search
        err = database.DB.QueryRow(`SELECT COUNT(*) FROM users`).Scan(&totalCount)
    }

    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to count users"})
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "users": users,
        "pagination": gin.H{
            "page":       pageInt,
            "limit":      limitInt,
            "total":      totalCount,
            "totalPages": (totalCount + limitInt - 1) / limitInt,
        },
    })
}


// Fetches detailed info about a specific user
func GetUserDetails(c *gin.Context) {
    userID := c.Param("id")
    
    if userID == "" {
        c.JSON(http.StatusBadRequest, gin.H{"error": "User ID is required"})
        return
    }

    // Get user basic info - REMOVE the is_active check to show ALL users
    var user User
    err := database.DB.QueryRow(`
        SELECT id, email, full_name, phone_number, balance, is_active, created_at, updated_at
        FROM users WHERE id = $1
    `, userID).Scan(
        &user.ID, &user.Email, &user.FullName, &user.PhoneNumber,
        &user.Balance, &user.IsActive, &user.CreatedAt, &user.UpdatedAt,
    )

    if err != nil {
        if err == sql.ErrNoRows {
            c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
        } else {
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch user"})
        }
        return
    }

    // Get user's devices
    var devices []Device
    rows, err := database.DB.Query(`
        SELECT id, device_id, device_name, is_verified, verified_at, created_at
        FROM devices WHERE user_id = $1 ORDER BY created_at DESC
    `, userID)

    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch user devices"})
        return
    }
    defer rows.Close()

    for rows.Next() {
        var device Device
        err := rows.Scan(
            &device.ID, &device.DeviceID, &device.DeviceName,
            &device.IsVerified, &device.VerifiedAt, &device.CreatedAt,
        )
        if err != nil {
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan device"})
            return
        }
        devices = append(devices, device)
    }

    // Get user's recent transactions
    var transactions []Transaction
    transRows, err := database.DB.Query(`
        SELECT id, type, amount, balance_before, balance_after, description, created_at
        FROM transactions WHERE user_id = $1 
        ORDER BY created_at DESC LIMIT 10
    `, userID)

    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch transactions"})
        return
    }
    defer transRows.Close()

    for transRows.Next() {
        var transaction Transaction
        err := transRows.Scan(
            &transaction.ID, &transaction.Type, &transaction.Amount,
            &transaction.BalanceBefore, &transaction.BalanceAfter,
            &transaction.Description, &transaction.CreatedAt,
        )
        if err != nil {
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan transaction"})
            return
        }
        transactions = append(transactions, transaction)
    }

    c.JSON(http.StatusOK, gin.H{
        "user": user,
        "devices": devices,
        "recent_transactions": transactions,
    })
}

// Display all pending device verifications
func GetPendingDevices(c *gin.Context) {
	
	var devices []PendingDevice

	query := `
		SELECT 
			d.id,
			d.user_id,
			u.email as user_email,
			u.full_name as user_name,
			d.device_id,
			d.device_name,
			d.created_at
		FROM devices d
		JOIN users u ON d.user_id = u.id
		WHERE d.is_verified = false
		ORDER BY d.created_at DESC
	`
	
	rows, err := database.DB.Query(query)
	if err != nil {
		fmt.Println("Failed to fetch pending devices:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch pending devices"})
		return
	}
	defer rows.Close()

	deviceCount := 0
	for rows.Next() {
		var device PendingDevice
		err := rows.Scan(
			&device.ID,
			&device.UserID,
			&device.UserEmail,
			&device.UserName,
			&device.DeviceID,
			&device.DeviceName,
			&device.CreatedAt,
		)
		if err != nil {
			fmt.Println(" Failed to scan device:", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan device"})
			return
		}
		devices = append(devices, device)
		deviceCount++
	}
	
	// Always return a JSON array, even if empty
	c.JSON(http.StatusOK, devices)
}


// VerifyDevice marks a device as verified by an admin
func VerifyDevice(c *gin.Context) {
	deviceID := c.Param("deviceId")
	if deviceID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Device ID is required"})
		return
	}

	// Get admin ID from JWT context
	adminID, exists := c.Get("admin_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Admin not authenticated"})
		return
	}

	// Start a transaction to update both device and user
	tx, err := database.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}

	// First, get the user_id for this device
	var userID string
	err = tx.QueryRow(`
		SELECT user_id FROM devices WHERE id = $1
	`, deviceID).Scan(&userID)

	if err != nil {
		tx.Rollback()
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Device not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		}
		return
	}

	// Update device verification status
	result, err := tx.Exec(`
		UPDATE devices 
		SET is_verified = true, verified_by = $1, verified_at = NOW()
		WHERE id = $2 AND is_verified = false
	`, adminID, deviceID)

	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify device"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		tx.Rollback()
		c.JSON(http.StatusNotFound, gin.H{"error": "Device not found or already verified"})
		return
	}

	// ✅ AUTO-ACTIVATE THE USER
	_, err = tx.Exec(`
		UPDATE users 
		SET is_active = true, updated_at = NOW()
		WHERE id = $1
	`, userID)

	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to activate user"})
		return
	}

	// Commit the transaction
	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to complete verification"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Device verified and user activated successfully",
		"device_id": deviceID,
		"user_id": userID,
	})
}

// List all transactions with filters and pagination
func GetAllTransactions(c *gin.Context) {
	// Get pagination and filters
	page := c.DefaultQuery("page", "1")
	limit := c.DefaultQuery("limit", "20")
	transactionType := c.Query("type") // "deposit" or "withdrawal"
	userSearch := c.Query("user_search") // Search by name or email
	
	pageInt, _ := strconv.Atoi(page)
	limitInt, _ := strconv.Atoi(limit)
	offset := (pageInt - 1) * limitInt

	// Always initialize as empty array
	transactions := []Transaction{}
	var totalCount int

	baseQuery := `
		SELECT 
			t.id,
			t.user_id,
			u.full_name as user_name,
			u.email as user_email,
			t.type,
			t.amount,
			t.balance_before,
			t.balance_after,
			t.description,
			t.created_at
		FROM transactions t
		JOIN users u ON t.user_id = u.id
		WHERE 1=1
	`

	countQuery := `
		SELECT COUNT(*)
		FROM transactions t
		JOIN users u ON t.user_id = u.id
		WHERE 1=1
	`

	// Build query parameters
	queryParams := []interface{}{}
	paramCount := 0

	if transactionType != "" {
		paramCount++
		baseQuery += fmt.Sprintf(" AND t.type = $%d", paramCount)
		countQuery += fmt.Sprintf(" AND t.type = $%d", paramCount)
		queryParams = append(queryParams, transactionType)
	}

	if userSearch != "" {
		paramCount++
		searchParam := "%" + userSearch + "%"
		baseQuery += fmt.Sprintf(" AND (u.full_name ILIKE $%d OR u.email ILIKE $%d)", paramCount, paramCount)
		countQuery += fmt.Sprintf(" AND (u.full_name ILIKE $%d OR u.email ILIKE $%d)", paramCount, paramCount)
		queryParams = append(queryParams, searchParam)
	}

	// Add pagination parameters
	paramCount++
	baseQuery += fmt.Sprintf(" ORDER BY t.created_at DESC LIMIT $%d", paramCount)
	queryParams = append(queryParams, limitInt)
	
	paramCount++
	baseQuery += fmt.Sprintf(" OFFSET $%d", paramCount)
	queryParams = append(queryParams, offset)

	// Execute query
	rows, err := database.DB.Query(baseQuery, queryParams...)
	if err != nil {
		fmt.Println(" Failed to fetch transactions:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch transactions"})
		return
	}
	defer rows.Close()

	for rows.Next() {
		var transaction Transaction
		err := rows.Scan(
			&transaction.ID,
			&transaction.UserID,
			&transaction.UserName,
			&transaction.UserEmail,
			&transaction.Type,
			&transaction.Amount,
			&transaction.BalanceBefore,
			&transaction.BalanceAfter,
			&transaction.Description,
			&transaction.CreatedAt,
		)
		if err != nil {
			fmt.Println("Failed to scan transaction:", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan transaction"})
			return
		}
		transactions = append(transactions, transaction)
	}

	// Get total count (remove pagination params for count query)
	countParams := queryParams[:len(queryParams)-2] // Remove LIMIT and OFFSET
	err = database.DB.QueryRow(countQuery, countParams...).Scan(&totalCount)
	if err != nil {
		fmt.Println(" Failed to count transactions:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to count transactions"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"transactions": transactions,
		"pagination": gin.H{
			"page":       pageInt,
			"limit":      limitInt,
			"total":      totalCount,
			"totalPages": (totalCount + limitInt - 1) / limitInt,
		},
	})
}


func GetDashboardStats(c *gin.Context) {
	fmt.Println("📊 GetDashboardStats called")
	
	var stats DashboardStats

	// Get total active users
	err := database.DB.QueryRow(`
		SELECT COUNT(*) 
		FROM users 
		WHERE is_active = true
	`).Scan(&stats.TotalUsers)
	if err != nil {
		fmt.Println("Failed to get total users:", err)
		stats.TotalUsers = 0
	}

	// Get total balance across all users
	var totalBalance sql.NullFloat64
	err = database.DB.QueryRow(`
		SELECT COALESCE(SUM(balance), 0) 
		FROM users 
		WHERE is_active = true
	`).Scan(&totalBalance)
	if err != nil {
		fmt.Println(" Failed to get total balance:", err)
		stats.TotalBalance = 0
	} else {
		stats.TotalBalance = totalBalance.Float64
	}

	// Get pending devices count
	err = database.DB.QueryRow(`
		SELECT COUNT(*) 
		FROM devices 
		WHERE is_verified = false
	`).Scan(&stats.PendingDevices)
	if err != nil {
		fmt.Println(" Failed to get pending devices:", err)
		stats.PendingDevices = 0
	}

	// Get today's transactions count and volume
	today := time.Now().Format("2006-01-02")
	var todayVolume sql.NullFloat64
	err = database.DB.QueryRow(`
		SELECT 
			COUNT(*), 
			COALESCE(SUM(amount), 0)
		FROM transactions 
		WHERE DATE(created_at) = $1
	`, today).Scan(&stats.TodayTransactions, &todayVolume)
	if err != nil {
		fmt.Println(" Failed to get today's transactions:", err)
		stats.TodayTransactions = 0
		stats.TodayVolume = 0
	} else {
		stats.TodayVolume = todayVolume.Float64
	}

	// Get weekly volume (last 7 days)
	var weeklyVolume sql.NullFloat64
	err = database.DB.QueryRow(`
		SELECT COALESCE(SUM(amount), 0)
		FROM transactions 
		WHERE created_at >= $1
	`, time.Now().AddDate(0, 0, -7)).Scan(&weeklyVolume)
	if err != nil {
		fmt.Println(" Failed to get weekly volume:", err)
		stats.WeeklyVolume = 0
	} else {
		stats.WeeklyVolume = weeklyVolume.Float64
	}

	// Get active users (users with transactions in last 30 days)
	err = database.DB.QueryRow(`
		SELECT COUNT(DISTINCT user_id)
		FROM transactions 
		WHERE created_at >= $1
	`, time.Now().AddDate(0, 0, -30)).Scan(&stats.ActiveUsers)
	if err != nil {
		fmt.Println(" Failed to get active users:", err)
		stats.ActiveUsers = 0
	}

	fmt.Printf("✅ Dashboard stats - Users: %d, Balance: $%.2f, Pending: %d\n", 
		stats.TotalUsers, stats.TotalBalance, stats.PendingDevices)

	c.JSON(http.StatusOK, stats)
}