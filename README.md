
# CloudOps Task Manager — AWS Three-Tier Architecture with Ansible

An end-to-end DevOps project that automates AWS infrastructure provisioning and deploys a three-tier task management application using Ansible, EC2, Nginx, Flask, Gunicorn, and Amazon RDS.

## Project Overview

CloudOps Task Manager is a web-based task management application deployed on AWS using an automated three-tier architecture.

The infrastructure is provisioned and configured using Ansible playbooks. The frontend is served by Nginx on a public EC2 instance, while the Flask REST API runs through Gunicorn on a private EC2 instance. Application data is stored in a private Amazon RDS MySQL database.

The application supports:
- Creating tasks
- Viewing tasks
- Updating tasks
- Deleting tasks
- Task status management: Pending, In Progress, Completed
- Task priority management: Low, Medium, High
- Dashboard summaries, search, and status filtering

## Architecture

```text
                    Internet
                       |
                       v
             +---------------------+
             |   Frontend EC2      |
             |   Public Subnet     |
             |   Nginx :80         |
             +---------------------+
                       |
                 /api reverse proxy
                       |
                       v
             +---------------------+
             |   Backend EC2       |
             |   Private Subnet    |
             |   Gunicorn :5000    |
             |   Flask REST API    |
             +---------------------+
                       |
                       v
             +---------------------+
             |   Amazon RDS        |
             |   Private DB subnet |
             |   MySQL :3306       |
             +---------------------+
```

### AWS Network Design

| Component | Configuration |
|---|---|
| AWS Region | ap-south-1 (Mumbai) |
| VPC CIDR | 10.0.0.0/16 |
| Public subnet 1 | 10.0.1.0/24 |
| Public subnet 2 | 10.0.2.0/24 |
| Private application subnet 1 | 10.0.11.0/24 |
| Private application subnet 2 | 10.0.12.0/24 |
| Private database subnet 1 | 10.0.21.0/24 |
| Private database subnet 2 | 10.0.22.0/24 |
| Frontend | Public EC2 |
| Backend | Private EC2 |
| Database | Private Amazon RDS MySQL |

The subnets are distributed across two Availability Zones.

### Security Design

- Frontend security group allows HTTP traffic on port 80.
- SSH access to the frontend is restricted to the administrator IP.
- Backend application traffic on port 5000 is allowed from the frontend security group.
- Backend SSH access is allowed through the frontend bastion host.
- RDS MySQL traffic on port 3306 is allowed only from the backend security group.
- RDS is not publicly accessible.
- The backend is accessed through the frontend using SSH ProxyCommand.

**Network note:** The private subnets do not use a NAT Gateway in this lab. Backend dependencies are transferred from the local machine and installed offline.

## Technology Stack

### Infrastructure and Automation
- AWS VPC
- Amazon EC2
- Amazon RDS for MySQL
- AWS Security Groups
- Ansible
- Ubuntu 24.04 LTS

### Application
- Python
- Flask
- PyMySQL
- Gunicorn
- MySQL 8.x
- HTML
- CSS
- JavaScript
- Nginx

## Repository Structure

```text
ansible-three-tier-lab/
├── ansible.cfg
├── .gitignore
├── README.md
│
├── inventory/
│   ├── hosts.example.ini
│   └── group_vars/
│       └── all/
│           └── vars.yml.example
│
├── playbooks/
│   ├── network.yml
│   ├── network_components.yml
│   ├── security.yml
│   ├── keypair.yml
│   ├── check_keypair.yml
│   ├── find_ami.yml
│   ├── compute.yml
│   ├── database.yml
│   ├── configure_backend.yml
│   ├── backend_service.yml
│   └── deploy_frontend.yml
│
└── files/
    ├── backend/
    │   ├── app.py
    │   ├── requirements.txt
    │   ├── schema.sql
    │   └── .env.example
    │
    └── frontend/
        ├── index.html
        ├── styles.css
        ├── app.js
        └── cloudops.conf
```

Local-only files such as the real inventory, actual variables, SSH keys, credentials, downloaded packages, and virtual environments are excluded from Git.

## Prerequisites

- AWS account
- IAM permissions for VPC, EC2, security groups, and RDS
- Ansible installed on the control machine
- Python 3 and boto3
- `amazon.aws` Ansible collection
- AWS credentials configured locally
- An EC2 SSH key pair
- An Ubuntu-based control machine or WSL environment

Install the AWS collection:

```bash
ansible-galaxy collection install amazon.aws
```

Install Python dependencies required by the control machine:

```bash
python3 -m pip install boto3 botocore
```

## Configuration

Clone the repository:

```bash
git clone https://github.com/YOUR_GITHUB_USERNAME/ansible-three-tier-lab.git
cd ansible-three-tier-lab
```

Create your local Ansible variables file:

```bash
cp inventory/group_vars/all/vars.yml.example \
inventory/group_vars/all/vars.yml
```

Edit the local variables:

```bash
nano inventory/group_vars/all/vars.yml
```

Set your own administrator public IP and review the AWS configuration.

Create your local inventory:

```bash
cp inventory/hosts.example.ini inventory/hosts.ini
```

Update the inventory with your own EC2 addresses and SSH private key path.

Configure AWS credentials locally using a secure method. Never commit AWS credentials, SSH private keys, database passwords, or `.env` files.

## Deployment Workflow

The infrastructure and application are deployed in stages.

### 1. Provision the VPC

```bash
ansible-playbook playbooks/network.yml
```

### 2. Create subnets and network components

```bash
ansible-playbook playbooks/network_components.yml
```

### 3. Configure security groups

```bash
ansible-playbook playbooks/security.yml
```

### 4. Create and verify the EC2 key pair

```bash
ansible-playbook playbooks/check_keypair.yml
ansible-playbook playbooks/keypair.yml
```

Review the key-pair playbooks before execution and avoid recreating an existing key pair whose private key is unavailable.

### 5. Retrieve the Ubuntu AMI and provision EC2 instances

```bash
ansible-playbook playbooks/find_ami.yml
ansible-playbook playbooks/compute.yml
```

### 6. Provision the RDS database

```bash
ansible-playbook playbooks/database.yml
```

### 7. Configure and deploy the backend

Prepare a local database password file outside the repository and configure the path referenced by the backend playbook.

Transfer the backend dependencies to the private EC2 instance when it has no internet access.

Run:

```bash
ansible-playbook playbooks/configure_backend.yml
ansible-playbook playbooks/backend_service.yml
```

### 8. Deploy the frontend

Update the backend private IP in `files/frontend/cloudops.conf` before deployment.

Run:

```bash
ansible-playbook playbooks/deploy_frontend.yml
```

### 9. Verify the application

Check Ansible connectivity:

```bash
ansible all -m ping
```

Check the backend health endpoint:

```bash
ansible backend_servers -m uri \
-a "url=http://127.0.0.1:5000/api/health return_content=true"
```

Check the frontend reverse proxy:

```bash
ansible frontend_servers -m uri \
-a "url=http://127.0.0.1/api/health return_content=true"
```

Open the frontend EC2 public IP in a browser.

## REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Application and database health |
| GET | `/api/tasks` | Retrieve all tasks |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/<id>` | Update a task |
| DELETE | `/api/tasks/<id>` | Delete a task |

## Validation Performed

The deployed environment was tested successfully:

- Ansible connectivity to localhost and both EC2 instances.
- SSH access to the private backend through the frontend bastion.
- Backend-to-RDS MySQL connectivity.
- Gunicorn systemd service running and enabled.
- Flask health endpoint returned HTTP 200.
- Tasks endpoint returned HTTP 200.
- Nginx successfully proxied API requests to the private backend.
- Frontend task creation, editing, and deletion tested through the browser.

## Security Considerations

This is a learning and portfolio project, not a production-hardened application.

For production use, consider adding:
- Authentication and authorization
- HTTPS with TLS certificates
- Application secrets management
- Input validation and rate limiting
- Database backup and recovery strategy
- Monitoring, logging, and alerting
- Infrastructure state and change management

Do not commit:
- AWS access keys
- SSH private keys
- Database passwords
- Actual `.env` files
- Private inventory details
- Local secret files

## Cost and Cleanup

AWS resources may incur charges while running.

This project uses EC2 instances and Amazon RDS. Review the resources in your AWS account and delete them when the lab is no longer needed.

Before deleting:
- Back up any data you want to retain.
- Decide whether to retain a final RDS snapshot.
- Delete dependent resources in the correct order.
- Verify that no billable resources remain.

## Author

**Your Name**

DevOps | AWS | Ansible | Python | Linux | Cloud Infrastructure

---

If you found this project useful, feel free to star the repository.
