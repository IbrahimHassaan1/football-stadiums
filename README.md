# World Football Stadiums

A cross-platform app showcasing football stadiums worldwide with multilingual support and real-time updates.

## Features

- 30+ languages
- Real-time stadium updates via SignalR
- Searchable database of global stadiums
- Image gallery from Wikimedia Commons
- Interactive maps

## Project Structure

```
football-stadiums/
├── api/         # Node.js backend
├── web/         # Next.js frontend
├── mobile/      # React Native (Expo) mobile app
├── shared/      # Shared types and utilities
├── scripts/     # Data ingestion scripts
└── terraform/   # Azure infrastructure as code
```

## Setup

### Prerequisites

- Node.js 20+
- PNPM
- Azure CLI
- Terraform 1.6+

### Local Development

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Set up environment variables:
   ```bash
   cp .env.example .env
   ```

3. Run the API locally:
   ```bash
   pnpm dev:api
   ```

4. Run the web app:
   ```bash
   pnpm dev:web
   ```

5. Run the mobile app:
   ```bash
   pnpm dev:mobile
   ```

### Deployment

Deploy to Azure:
```bash
cd terraform
terraform init
terraform apply
```

Build and push Docker images:
```bash
docker build -t ghcr.io/football-stadiums/api:latest ./api
docker push ghcr.io/football-stadiums/api:latest
```