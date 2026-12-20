variable "region" {
  description = "AWS region to run in."
  type        = string
  default     = "ap-southeast-2"
}

variable "instance_type" {
  description = "EC2 size. t3.micro (1 GB RAM plus 2 GB swap) is enough for a family-sized group; t3.small doubles the RAM."
  type        = string
  default     = "t3.micro"
}

variable "github_repository" {
  description = "owner/name of the GitHub repo allowed to deploy."
  type        = string
  default     = "amamoon/shelf_story"
}

variable "create_github_oidc_provider" {
  description = "Set false if this AWS account already has the token.actions.githubusercontent.com OIDC provider."
  type        = bool
  default     = true
}

variable "budget_email" {
  description = "Where to send the monthly cost alert."
  type        = string
}

variable "monthly_budget_usd" {
  description = "Alert when forecast or actual spend passes this many US dollars in a month."
  type        = number
  default     = 20
}

variable "app_time_zone" {
  description = "IANA time zone used to decide what 'today' is for due dates."
  type        = string
  default     = "Australia/Sydney"
}

variable "domain_name" {
  description = "Optional custom domain pointed at the server. Leave empty to use a free <ip>.sslip.io address."
  type        = string
  default     = ""
}
