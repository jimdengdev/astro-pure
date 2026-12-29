---
title: 'Deploying New-API, Sub2API and CPA on One Shared Database'
publishDate: '2026-07-06T07:02:00'
description: 'Deploy New-API, Sub2API and CPA with Docker Compose on one Linux server, sharing a single PostgreSQL and Redis, behind Caddy with automatic HTTPS.'
tags:
  - 'caddy'
  - 'newapi'
  - 'sub2api'
  - 'cpa'
  - 'notes'
  - 'backend'
comment: true
draft: false
language: 'English'
link: 'deploy-newapi-sub2api-cpa-docker-compose'
aiSummary: 'This post shows how to run New-API, Sub2API and CPA together with Docker Compose while sharing one PostgreSQL and one Redis instance, isolating each app by database and Redis DB index. Caddy fronts all three services with per-domain reverse proxies and automatic Let''s Encrypt certificates, while app ports stay bound to 127.0.0.1. It also records five real deployment pitfalls, from Sub2API''s port mapping to Caddy wildcard certificate failures.'
---

## Background

Recently I needed to deploy a set of AI API services on a server, involving three components: [New-API](https://github.com/Calcium-Ion/new-api) (an AI API management and distribution system), [Sub2API](https://github.com/weishaw-wu/sub2api) (a subscription conversion service) and [CPA](https://github.com/Calcium-Ion/cpa) (an API billing panel). All of them need PostgreSQL and Redis. Giving each one its own database would waste resources and make backups a hassle, so I wanted the three of them to share one storage stack.

This post records how to wire them together with Docker Compose, share the infrastructure, and put Caddy in front as a unified reverse proxy.

## Architecture Overview

```plain
┌──────────────────────────────────────────────┐
│                   Caddy                       │
│      (HTTPS reverse proxy + auto certs)       │
│                                               │
│  sub.example.com     → localhost:28080        │
│  newapi.example.com  → localhost:13000        │
│  cpa.example.com     → localhost:8317         │
│  http:// (direct IP) → 403 Forbidden          │
└──────────────┬───────────────────────────────┘
               │
┌──────────────▼───────────────────────────────┐
│          Docker Network: ai-net               │
│                                               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │ New-API  │ │ Sub2API  │ │   CPA    │      │
│  │  :13000  │ │  :28080  │ │  :8317   │      │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘      │
│       │            │            │             │
│       └────────────┼────────────┘             │
│                    │                          │
│       ┌────────────┴────────────┐             │
│       │  PostgreSQL 16-Alpine   │             │
│       │  Redis 7-Alpine         │             │
│       └─────────────────────────┘             │
└───────────────────────────────────────────────┘
```

A few key design decisions:

- All application ports bind only to `127.0.0.1` and are never exposed directly to the public internet
- Redis is isolated by DB index (New-API uses DB0, Sub2API uses DB1)
- Caddy automatically requests Let's Encrypt certificates

## Environment Setup

### Server Requirements

- A Linux server (this post uses Ubuntu 22.04 as the example)
- Docker + Docker Compose v2
- Domains already pointing to the server IP

### Create the Project Directory

```bash
mkdir -p /opt/ai-services/pg-init
cd /opt/ai-services
```

## Configuration Files

### `.env` Environment Variables

```bash
# PostgreSQL
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_strong_password

# Redis
REDIS_PASSWORD=your_redis_password

# Database name
SUB2API_DB=sub2api

# Service ports
NEW_API_PORT=13000
SUB2API_PORT=28080
CPA_PORT=8317
```

### PostgreSQL Initialization Script

`pg-init/01-init.sql`:

```sql
-- Create the sub2api database
CREATE DATABASE sub2api;

-- Grant privileges on the public schema (required on PostgreSQL 15+)
\c sub2api
GRANT ALL ON SCHEMA public TO newapi;
```

### `docker-compose.yml`

```yaml
version: '3.8'

services:
  # ==================== Infrastructure ====================
  postgres:
    image: postgres:16-alpine
    container_name: postgres
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    ports:
      - '127.0.0.1:54321:5432'
    volumes:
      - ./pgdata:/var/lib/postgresql/data
      - ./pg-init:/docker-entrypoint-initdb.d
    networks:
      - ai-net
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U ${POSTGRES_USER}']
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: redis
    restart: always
    command: redis-server --requirepass ${REDIS_PASSWORD}
    ports:
      - '127.0.0.1:6379:6379'
    volumes:
      - ./redisdata:/data
    networks:
      - ai-net
    healthcheck:
      test: ['CMD', 'redis-cli', '-a', '${REDIS_PASSWORD}', 'ping']
      interval: 10s
      timeout: 5s
      retries: 5

  # ==================== Application services ====================
  new-api:
    image: calciumion/new-api:latest
    container_name: new-api
    restart: always
    ports:
      - '127.0.0.1:${NEW_API_PORT}:3000'
    environment:
      SQL_DSN: 'postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/postgres'
      REDIS_CONN_STRING: 'redis://:${REDIS_PASSWORD}@redis:6379/0'
      SESSION_SECRET: 'change-me-to-random-string'
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - ai-net

  sub2api:
    image: weishaw/sub2api:latest
    container_name: sub2api
    restart: always
    ports:
      - '127.0.0.1:${SUB2API_PORT}:28080'
    environment:
      DATABASE_TYPE: postgres
      DATABASE_HOST: postgres
      DATABASE_PORT: '5432'
      DATABASE_USER: ${POSTGRES_USER}
      DATABASE_PASSWORD: ${POSTGRES_PASSWORD}
      DATABASE_NAME: ${SUB2API_DB}
      REDIS_HOST: redis
      REDIS_PORT: '6379'
      REDIS_PASSWORD: ${REDIS_PASSWORD}
      REDIS_DB: '1'
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - ai-net

  cpa:
    image: calciumion/cpa:latest
    container_name: cpa
    restart: always
    ports:
      - '127.0.0.1:${CPA_PORT}:8317'
    environment:
      PORT: '8317'
      SQL_DSN: 'postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/postgres'
      REDIS_CONN_STRING: 'redis://:${REDIS_PASSWORD}@redis:6379/0'
      SESSION_SECRET: 'change-me-to-random-string'
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - ai-net

networks:
  ai-net:
    driver: bridge
```

> **Note**: Sub2API's port mapping is `28080:28080`, because the container actually listens on port 28080 internally (the setup wizard persists the port into the database). If you write `28080:8080`, you will not be able to connect once initialization finishes.

## Starting the Services

```bash
cd /opt/ai-services
docker compose up -d
```

Check the service status:

```bash
docker compose ps
```

All services should show as `Up` and `healthy`.

## Sub2API Setup Wizard

1. Open `http://<server-IP>:28080` in your browser
2. Fill in the database details in the wizard (service name `postgres`, port `5432`) and the Redis details (service name `redis`, port `6379`, DB `1`)
3. After initialization completes, the container restarts and listens on port 28080

> If initialization times out, just refresh the page and fill it in again. The data is already stored in the database and will not be lost.

## Caddy Reverse Proxy

### Installing Caddy

```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
  | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
  | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install caddy
```

### Caddyfile Configuration

```text
# Block direct IP access
http:// {
    respond "Forbidden" 403
}

# Sub2API
sub.example.com {
    reverse_proxy localhost:28080
}

# New-API
newapi.example.com {
    reverse_proxy localhost:13000
}

# CPA
cpa.example.com {
    reverse_proxy localhost:8317
}
```

> **Important**: Do not use a `*.example.com` wildcard block. That makes Caddy try to request a wildcard SSL certificate, and the HTTP-01 challenge does not support wildcard certificates, so certificate issuance will fail.

Reload the configuration:

```bash
caddy validate --config /etc/caddy/Caddyfile
caddy fmt --overwrite /etc/caddy/Caddyfile
caddy reload --config /etc/caddy/Caddyfile
```

Open ports 80/443:

```bash
ufw allow 80/tcp
ufw allow 443/tcp
```

## Pitfalls Encountered

### 1. Redis Connection Timeout

**Symptom**: `context deadline exceeded`

**Cause**: The firewall blocked the Docker network range from reaching Redis. Docker uses the `172.x.x.x` range by default, while `ufw` only allows `127.0.0.1` out of the box.

**Fix**:

```bash
ufw allow from 172.16.0.0/12 to any port 5432 proto tcp
ufw allow from 172.16.0.0/12 to any port 6379 proto tcp
```

### 2. Connection Reset After Sub2API Initialization

**Symptom**: After finishing the setup wizard, visiting the page gives `Connection reset by peer`.

**Cause**: The container actually listens on port 28080 internally (written into the database during initialization), but the port mapping was written as `28080:8080`. Nothing inside the container listens on 8080, so of course the connection gets reset.

**Diagnosis**:

```bash
docker exec sub2api netstat -tlnp
# Output shows: tcp  0  0 :::28080  :::*  LISTEN
```

Once you confirm the container listens on 28080, change the port mapping to `"${SUB2API_PORT}:28080"` and it works.

### 3. CPA Shows Port `:0`

**Cause**: The CPA container did not read the port configuration correctly.

**Fix**: Add the `PORT: "8317"` environment variable to CPA's environment.

### 4. Caddy Wildcard Certificate Issuance Failure

**Error log**:

```plain
could not get certificate from issuer ... *.example.com
```

**Cause**: The Caddyfile contained a `*.example.com` wildcard domain, and Let's Encrypt's HTTP-01 challenge does not support wildcard certificates.

**Fix**: Remove the wildcard block and use an `http://` block returning 403 to block direct IP access instead.

### 5. PostgreSQL Database Initialization Failure

**Cause**: PostgreSQL 15+ does not grant privileges on the public schema by default.

**Fix**: Add `GRANT ALL ON SCHEMA public TO newapi;` to `01-init.sql`.

## Maintenance Commands Cheat Sheet

```bash
# Show all container statuses
docker compose ps

# Follow a specific container's logs
docker logs -f new-api
docker logs -f sub2api
docker logs -f cpa

# Restart a single service
docker compose restart sub2api

# Stop all services
docker compose down

# Update images and restart
docker compose pull
docker compose up -d

# Open a shell in a container
docker exec -it postgres psql -U postgres
docker exec -it sub2api sh

# Back up the database
docker exec postgres pg_dump -U postgres sub2api > sub2api_backup.sql

# Caddy logs
journalctl -u caddy -f
```

## Security Recommendations

1. **Change the default passwords**: Make sure every service's Session Secret / JWT Secret is changed to a random string
2. **Firewall**: Open only ports 80/443, and bind application ports to 127.0.0.1 only
3. **Database passwords**: Use stronger `POSTGRES_PASSWORD` and `REDIS_PASSWORD` values in production
4. **Regular backups**: Run `pg_dump` backups regularly, or mount persistent volumes
5. **Automatic certificate renewal**: Caddy renews Let's Encrypt certificates automatically, no manual intervention needed

## Summary

The core idea of this setup is **shared infrastructure, isolated application data**. Docker Compose manages all the services, PostgreSQL and Redis each run as a single instance, and the three applications' data is separated by different databases / DB indexes. Caddy serves as the unified entry point handling HTTPS and reverse proxying, with a concise configuration and automatically managed certificates.

Once the whole deployment is done, each of the three services has its own domain with automatic HTTPS, direct IP access is rejected, and the database and cache share one infrastructure stack, keeping operational overhead very low.
