package controllers

import "time"

type Admin struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	FullName     string    `json:"full_name"`
	IsActive     bool      `json:"is_active"`
	CreatedAt    time.Time `json:"created_at"`
}

type User struct {
    ID          string    `json:"id"`
    Email       string    `json:"email"`
    PasswordHash string   `json:"-"` // Hidden from JSON
    FullName    string    `json:"full_name"`
    PhoneNumber string    `json:"phone_number,omitempty"`
    Balance     float64   `json:"balance"`
    IsActive    bool      `json:"is_active"`
    CreatedAt   time.Time `json:"created_at"`
    UpdatedAt   time.Time `json:"updated_at"`
}


type UserWithDevice struct {
    ID                string    `json:"id"`
    Email             string    `json:"email"`
    FullName          string    `json:"full_name"`
    PhoneNumber       string    `json:"phone_number,omitempty"`
    Balance           float64   `json:"balance"`
    IsActive          bool      `json:"is_active"`
    CreatedAt         time.Time `json:"created_at"`
    UpdatedAt         time.Time `json:"updated_at"`
    HasVerifiedDevice bool      `json:"has_verified_device"`
}


type Device struct {
    ID         string     `json:"id"`
    DeviceID   string     `json:"device_id"`
    DeviceName string     `json:"device_name"`
    IsVerified bool       `json:"is_verified"`
    VerifiedAt *time.Time `json:"verified_at,omitempty"`
    CreatedAt  time.Time  `json:"created_at"`
}

  
type Transaction struct {
	ID            string    `json:"id"`
	UserID        string    `json:"user_id"`
	UserName      string    `json:"user_name"`
	UserEmail     string    `json:"user_email"`
	Type          string    `json:"type"`
	Amount        float64   `json:"amount"`
	BalanceBefore float64   `json:"balance_before"`
	BalanceAfter  float64   `json:"balance_after"`
	Description   string    `json:"description"`
	CreatedAt     time.Time `json:"created_at"`
}


type PendingDevice struct {
	ID         string `json:"id"`
	UserID     string `json:"user_id"`
	UserEmail  string `json:"user_email"`
	UserName   string `json:"user_name"`
	DeviceID   string `json:"device_id"`
	DeviceName string `json:"device_name"`
	CreatedAt  string `json:"created_at"`
}

type DashboardStats struct {
	TotalUsers        int     `json:"total_users"`
	TotalBalance      float64 `json:"total_balance"`
	PendingDevices    int     `json:"pending_devices"`
	TodayTransactions int     `json:"today_transactions"`
	TodayVolume       float64 `json:"today_volume"`
	WeeklyVolume      float64 `json:"weekly_volume"`
	ActiveUsers       int     `json:"active_users"`
}