package main

import (
	"log"
	"net/http"
	"saving/database"
	"saving/routes"
	"time"

	"saving/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env file
	err := godotenv.Load()
	if err != nil {
		log.Println("No .env file found")
	}
	router := gin.Default() 	
	database.ConnectDatabase()

	// Add CORS middleware
	router.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"POST", "GET", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	    MaxAge: 12 * time.Hour,
	}))


	// Security headers
	router.Use(middleware.SecurityHeaders())

	routes.SetupAdminRoutes(router)
	routes.SetupClientRoutes(router)
	
	db := &database.Database{DB: database.DB}
	db.InitDatabase()
	router.GET("/api/", func(context *gin.Context) {
		context.JSON(http.StatusOK, gin.H{
			"message": "Welcome to the api",
		})
	})
	err = router.Run(":5050")
	if err != nil {
		panic(err)
	}
	
}