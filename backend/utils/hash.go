package utils

import (
	"crypto/sha512"
	"encoding/hex"
)

func SHA512Hash(password string) string {
	hash := sha512.New()
	hash.Write([]byte(password))
	return hex.EncodeToString(hash.Sum(nil))
}