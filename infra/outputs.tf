output "site_url" {
  value = "https://${local.site_address}"
}

output "instance_id" {
  value = aws_instance.app.id
}

output "github_variables" {
  description = "Add these as repository variables in GitHub (Settings > Secrets and variables > Actions > Variables)."
  value = {
    AWS_REGION          = var.region
    AWS_DEPLOY_ROLE_ARN = aws_iam_role.deploy.arn
    ECR_REPOSITORY_URL  = aws_ecr_repository.app.repository_url
    EC2_INSTANCE_ID     = aws_instance.app.id
  }
}
