terraform {
  required_version = "~> 1.6"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
}

# ---------------------------------------------------
# Resource Group
# ---------------------------------------------------
resource "azurerm_resource_group" "infra" {
  name     = "football-stadiums-rg"
  location = var.location
}

# ---------------------------------------------------
# PostgreSQL Flexible Server
# ---------------------------------------------------
resource "azurerm_postgresql_flexible_server" "infra" {
  name                = "stadium-db"
  location            = azurerm_resource_group.infra.location
  resource_group_name = azurerm_resource_group.infra.name

  administrator_login    = "adminuser"
  administrator_password = var.db_password

  sku_name               = "B_Gen5_1"
  storage_mb             = 5120
  version                = "16"
  zone                   = "1"
  storage_auto_grow_enabled = true
}

# ---------------------------------------------------
# App Service Plan (Linux)
# ---------------------------------------------------
resource "azurerm_service_plan" "infra" {
  name                = "stadium-app-plan"
  location            = azurerm_resource_group.infra.location
  resource_group_name = azurerm_resource_group.infra.name
  sku_name            = "B1"
  os_type             = "Linux"
}

# ---------------------------------------------------
# API Web App (Docker container)
# ---------------------------------------------------
resource "azurerm_linux_web_app" "api" {
  name                = "stadium-api"
  location            = azurerm_resource_group.infra.location
  resource_group_name = azurerm_resource_group.infra.name
  service_plan_id     = azurerm_service_plan.infra.id
  https_only          = true

  site_config {
    application_stack {
      docker_image      = "ghcr.io/football-stadiums/api:latest"
      docker_image_tag  = "latest"
    }
    cors {
      allowed_origins = [
        "https://${azurerm_linux_web_app.web.name}.azurewebsites.net",
        "exp://${azurerm_linux_web_app.mobile.name}.azurewebsites.net"
      ]
    }
  }

  app_settings = {
    DATABASE_URL           = "postgresql://adminuser:${var.db_password}@${azurerm_postgresql_flexible_server.infra.fully_qualified_domain_name}:5432/football?sslmode=require",
    AZURE_TRANSLATOR_KEY   = var.translator_key,
    SIGNALR_URL            = "https://${azurerm_signalr_service.infra.name}.service.signalr.net/client"
  }
}

# ---------------------------------------------------
# Frontend Web App (Next.js)
# ---------------------------------------------------
resource "azurerm_linux_web_app" "web" {
  name                = "stadium-web"
  location            = azurerm_resource_group.infra.location
  resource_group_name = azurerm_resource_group.infra.name
  service_plan_id     = azurerm_service_plan.infra.id
  https_only          = true

  site_config {
    application_stack {
      node_version = "~18"
    }
  }

  app_settings = {
    NEXT_PUBLIC_API_URL    = "https://${azurerm_linux_web_app.api.name}.azurewebsites.net",
    NEXT_PUBLIC_SIGNALR_URL = "https://${azurerm_signalr_service.infra.name}.service.signalr.net/client"
  }
}

# ---------------------------------------------------
# Mobile Web App (Expo) – optional container
# ---------------------------------------------------
resource "azurerm_linux_web_app" "mobile" {
  name                = "stadium-mobile"
  location            = azurerm_resource_group.infra.location
  resource_group_name = azurerm_resource_group.infra.name
  service_plan_id     = azurerm_service_plan.infra.id
  https_only          = true

  site_config {
    application_stack {
      docker_image = "ghcr.io/football-stadiums/mobile:latest"
    }
  }
}

# ---------------------------------------------------
# Azure Storage Account (for stadium images)
# ---------------------------------------------------
resource "azurerm_storage_account" "stadiums" {
  name                     = "footballimg${random_id.suffix.hex}"
  location                 = azurerm_resource_group.infra.location
  resource_group_name      = azurerm_resource_group.infra.name
  account_tier             = "Standard"
  account_replication_type = "LRS"
}

resource "azurerm_storage_container" "images" {
  name                  = "stadium-images"
  storage_account_name  = azurerm_storage_account.stadiums.name
  container_access_type = "blob"
}

# ---------------------------------------------------
# Azure SignalR Service
# ---------------------------------------------------
resource "azurerm_signalr_service" "infra" {
  name                = "stadium-signalr"
  location            = azurerm_resource_group.infra.location
  resource_group_name = azurerm_resource_group.infra.name
  sku                 = "Standard"
}

# ---------------------------------------------------
# Azure Cognitive Search (optional)
# ---------------------------------------------------
resource "azurerm_search_service" "infra" {
  name                = "stadium-search"
  location            = azurerm_resource_group.infra.location
  resource_group_name = azurerm_resource_group.infra.name
  sku                 = "basic"
}

# ---------------------------------------------------
# AD Application Registration (for auth / SignalR tokens)
# ---------------------------------------------------
resource "azuread_application" "stadiums" {
  display_name = "Football Stadiums"
  identifier_uris = ["api://${azurerm_linux_web_app.api.name}.azurewebsites.net"]
  web {
    redirect_uris = ["https://${azurerm_linux_web_app.web.name}.azurewebsites.net/api/auth/callback"]
  }
}

# ---------------------------------------------------
# Random suffix for globally unique naming
# ---------------------------------------------------
resource "random_id" "suffix" {
  byte_length = 4
}

# ---------------------------------------------------
# Variables
# ---------------------------------------------------
variable "location" {
  default = "West Europe"
}

variable "db_password" {
  description = "PostgreSQL admin password"
  sensitive   = true
}

variable "translator_key" {
  description = "Azure Translator subscription key"
  sensitive   = true
}
