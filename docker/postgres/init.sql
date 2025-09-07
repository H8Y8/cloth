-- Initialize database for Virtual Try-On MVP
-- This script sets up initial database configuration

-- Create extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create extension for crypto functions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Grant necessary permissions
GRANT ALL PRIVILEGES ON DATABASE virtual_tryon TO vtryon_user;