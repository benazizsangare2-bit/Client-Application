package routes

import (
	controllers "saving/controllers/client"
	"saving/middleware"

	"github.com/gin-gonic/gin"
)

func SetupClientRoutes(router *gin.Engine) {
	client := router.Group("/api/client")
	
	// Public client routes
	client.POST("/register", controllers.Register)
	client.POST("/login", controllers.Login)
	
	// Protected client routes
	// client := clientGroup.Group("")
	client.Use(middleware.ClientAuth())
	{
		client.POST("/deposit", controllers.Deposit)
		client.POST("/withdraw", controllers.Withdraw)
		client.GET("/balance", controllers.GetBalance)
	//	client.GET("/transactions", controllers.GetTransactions)
	}
}