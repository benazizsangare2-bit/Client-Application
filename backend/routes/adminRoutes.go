package routes

import (
	controllers "saving/controllers/admin"
	"saving/middleware"

	"github.com/gin-gonic/gin"
)

func SetupAdminRoutes(router *gin.Engine) {
	admin := router.Group("/api/admin")
	
	// Public admin routes
	// In routes/admin.go - Add to public routes
	admin.POST("/register", controllers.AdminRegister) // For Postman only
	admin.POST("/login", controllers.AdminLogin)
	
	// Protected admin routes (require JWT)
	admin.Use(middleware.AdminAuth())
	{
		admin.GET("/users", controllers.GetAllUsers)
		admin.GET("/users/:id", controllers.GetUserDetails)
		admin.GET("/devices/pending", controllers.GetPendingDevices)
		admin.PUT("/devices/:deviceId/verify", controllers.VerifyDevice)
		admin.GET("/transactions", controllers.GetAllTransactions)
		admin.GET("/dashboard/stats", controllers.GetDashboardStats)
	}
}