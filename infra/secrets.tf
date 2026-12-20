resource "random_password" "postgres" {
  length  = 32
  special = false
}

resource "random_password" "jwt" {
  length  = 64
  special = false
}

locals {
  site_address = var.domain_name != "" ? var.domain_name : "${replace(aws_eip.app.public_ip, ".", "-")}.sslip.io"
}

# Standard SSM parameters are free. deploy.sh reads them on the server.
resource "aws_ssm_parameter" "postgres_password" {
  name  = "/shelf-story/postgres_password"
  type  = "SecureString"
  value = random_password.postgres.result
}

resource "aws_ssm_parameter" "jwt_secret" {
  name  = "/shelf-story/jwt_secret"
  type  = "SecureString"
  value = random_password.jwt.result
}

resource "aws_ssm_parameter" "site_address" {
  name  = "/shelf-story/site_address"
  type  = "String"
  value = local.site_address
}

resource "aws_ssm_parameter" "app_time_zone" {
  name  = "/shelf-story/app_time_zone"
  type  = "String"
  value = var.app_time_zone
}
