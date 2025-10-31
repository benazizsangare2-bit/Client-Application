package controllers

// Client registration request
type RegisterRequest struct {
	Email       string `json:"email" binding:"required,email"`
	Password    string `json:"password" binding:"required,min=6"`
	FullName    string `json:"full_name" binding:"required"`
	PhoneNumber string `json:"phone_number" binding:"required"`
	DeviceID    string `json:"device_id" binding:"required"`
	DeviceName  string `json:"device_name" binding:"required"`
}

// Client login request  
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
	DeviceID string `json:"device_id" binding:"required"`
}

type DepositRequest struct {
	Amount      float64 `json:"amount" binding:"required,min=0.01"`
	Description string  `json:"description" binding:"required"`
}

type WithdrawRequest struct {
	Amount      float64 `json:"amount" binding:"required,min=0.01"`
	Description string  `json:"description" binding:"required"`
}