terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # State is kept on your machine (terraform.tfstate). It contains the generated secrets,
  # so don't commit it. Moving it to an S3 backend later is a few lines here.
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project = "shelf-story"
    }
  }
}
