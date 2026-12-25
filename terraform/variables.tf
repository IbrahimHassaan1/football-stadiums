variable "location" {
  description = "Azure region"
  default     = "West Europe"
}

variable "db_password" {
  description = "PostgreSQL admin password"
  sensitive   = true
}

variable "translator_key" {
  description = "Azure Translator subscription key"
  sensitive   = true
}
