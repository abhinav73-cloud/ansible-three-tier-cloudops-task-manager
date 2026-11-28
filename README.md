

# AWS Three-Tier CloudOps Task Manager

An end-to-end AWS three-tier application deployed and configured using Ansible automation.

This project demonstrates Infrastructure as Code (IaC), AWS networking, EC2 provisioning, private database deployment, configuration management, and application deployment using Ansible.

## Project Overview

The CloudOps Task Manager is a web-based application that allows users to create, manage, update, and delete tasks.

The application follows a three-tier architecture:

- **Frontend:** Nginx serving a responsive web interface.
- **Backend:** Python Flask REST API running with Gunicorn.
- **Database:** Amazon RDS for MySQL.

Ansible automates the provisioning and configuration of the AWS infrastructure and application components.

## Application Screenshots

### Dashboard

Displays task statistics, workspace overview, and task management interface.

![CloudOps Dashboard](docs/images/dashboard.png)

### Create Task

Create new tasks with descriptions, priorities, and statuses.

![Create Task](docs/images/create-task.png)

### Task Management

Manage tasks and track their progress across different statuses.

![Task Management](docs/images/task-management.png)

## Architecture

The application is deployed inside a custom AWS VPC across two Availability Zones.

```mermaid
flowchart TB
    USER["Internet User"]

    subgraph AWS["AWS Cloud - ap-south-1"]
        subgraph VPC["VPC - 10.0.0.0/16"]

            subgraph AZ1["Availability Zone: ap-south-1a"]
                subgraph PUB1["Public Subnet - 10.0.1.0/24"]
                    FE["Frontend EC2<br/>Nginx<br/>Port 80"]
                end

                subgraph APP1["Private App Subnet - 10.0.11.0/24"]
                    BE["Backend EC2<br/>Flask + Gunicorn<br/>Port 5000"]
                end

                subgraph DB1["Private DB Subnet - 10.0.21.0/24"]
                    DB["Amazon RDS<br/>MySQL<br/>Port 3306"]
                end
            end

            subgraph AZ2["Availability Zone: ap-south-1b"]
                PUB2["Public Subnet<br/>10.0.2.0/24"]
                APP2["Private App Subnet<br/>10.0.12.0/24"]
                DB2["Private DB Subnet<br/>10.0.22.0/24"]
            end
        end
    end

    USER -->|"HTTP :80"| FE
    FE -->|"API :5000"| BE
    BE -->|"MySQL :3306"| DB

    DB1 -.-> DB2

    style FE fill:#2563eb,color:#fff
    style BE fill:#059669,color:#fff
    style DB fill:#d97706,color:#fff
```

**Architecture flow:**

1. Users access the application through the public frontend EC2 instance.
2. Nginx serves the frontend and proxies API requests to the private backend.
3. Flask processes API requests and communicates with Amazon RDS.
4. MySQL stores application task data.

The second Availability Zone contains additional subnets for the network design and RDS subnet group. The deployed EC2 instances are in `ap-south-1a`, and the RDS instance is Single-AZ.

## AWS Infrastructure

| Component | Configuration |
|---|---|
| Cloud Provider | AWS |
| Region | ap-south-1 (Mumbai) |
| VPC | 10.0.0.0/16 |
| Availability Zones | ap-south-1a, ap-south-1b |
| Public Subnets | 2 |
| Private Application Subnets | 2 |
| Private Database Subnets | 2 |
| Frontend EC2 | t3.micro |
| Backend EC2 | t3.micro |
| Database | Amazon RDS MySQL |
| Database Instance | db.t3.micro |
| Database Storage | 20 GB gp3 |

### Network Design

| Subnet | CIDR | Purpose |
|---|---|---|
| Public Subnet 1 | 10.0.1.0/24 | Frontend EC2 |
| Public Subnet 2 | 10.0.2.0/24 | Additional public subnet |
| Private App Subnet 1 | 10.0.11.0/24 | Backend EC2 |
| Private App Subnet 2 | 10.0.12.0/24 | Additional application subnet |
| Private DB Subnet 1 | 10.0.21.0/24 | RDS subnet group |
| Private DB Subnet 2 | 10.0.22.0/24 | RDS subnet group |

### Security Groups

| Security Group | Allowed Traffic |
|---|---|
| Frontend SG | HTTP 80 from the internet; SSH 22 from administrator IP |
| Backend SG | SSH 22 and application port 5000 from permitted sources |
| Database SG | MySQL 3306 only from Backend SG |

The database is not publicly accessible.

## Technology Stack

### Cloud and Infrastructure
- Amazon Web Services (AWS)
- Amazon VPC
- Amazon EC2
- Amazon RDS
- Security Groups
- Ansible

### Frontend
- HTML5
- CSS3
- JavaScript
- Nginx

### Backend
- Python
- Flask
- Gunicorn
- PyMySQL

### Database
- MySQL 8.4

### Development Environment
- Ubuntu on WSL
- Git
- GitHub

## Repository Structure

```text
ansible-three-tier-lab/
│
├── ansible.cfg
├── .gitignore
├── README.md
├── LICENSE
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
│   ├── compute.yml
│   ├── database.yml
│   ├── configure.yml
│   ├── deploy.yml
│   ├── site.yml
│   ├── backend_service.yml
│   ├── configure_backend.yml
│   ├── deploy_frontend.yml
│   ├── check_keypair.yml
│   ├── keypair.yml
│   └── find_ami.yml
│
├── files/
│   ├── backend/
│   │   ├── app.py
│   │   ├── requirements.txt
│   │   ├── schema.sql
│   │   └── .env.example
│   │
│   └── frontend/
│       ├── index.html
│       ├── styles.css
│       ├── app.js
│       └── cloudops.conf
│
└── docs/
    └── images/
        ├── dashboard.png
        ├── create-task.png
        └── task-management.png
```

## Application Features

- Responsive task management dashboard.
- Create new tasks.
- View all tasks.
- Update existing tasks.
- Delete tasks.
- Assign task priorities: Low, Medium, High.
- Track task statuses: Pending, In Progress, Completed.
- Dashboard statistics.
- Search and status filtering.
- Persistent data storage using Amazon RDS MySQL.

## API Endpoints

The Flask backend exposes the following REST API endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check application and database health |
| GET | `/api/tasks` | Retrieve all tasks |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/<id>` | Update a task |
| DELETE | `/api/tasks/<id>` | Delete a task |

## Deployment Guide

### Prerequisites

- AWS account.
- Ansible installed on the control machine.
- Python and required AWS SDK dependencies.
- AWS IAM permissions for the required EC2, VPC, security group, and RDS operations.
- An existing AWS EC2 key pair and its private key.

### 1. Clone the Repository

```bash
git clone https://github.com/abhinav73-cloud/ansible-three-tier-cloudops-task-manager.git

cd ansible-three-tier-cloudops-task-manager
```

### 2. Configure Inventory

Create your local inventory file:

```bash
cp inventory/hosts.example.ini inventory/hosts.ini
```

Update the example values with your actual frontend and backend addresses and SSH key path.

### 3. Configure AWS Variables

Create your local variables file:

```bash
cp inventory/group_vars/all/vars.yml.example inventory/group_vars/all/vars.yml
```

Update the required AWS configuration and administrator IP address.

### 4. Configure Database Credentials

Create the local secrets directory and database password file.

The database password must remain outside the Git repository.

The original lab deployment uses:

```text
~/.ansible/secrets/db_password.yml
```

with the variable:

```yaml
db_password: YOUR_DATABASE_PASSWORD
```

Protect the file:

```bash
chmod 600 ~/.ansible/secrets/db_password.yml
```

### 5. Provision AWS Infrastructure

Execute the infrastructure playbooks in the appropriate order:

```bash
ansible-playbook playbooks/network.yml

ansible-playbook playbooks/network_components.yml

ansible-playbook playbooks/security.yml
```

### 6. Configure the EC2 Key Pair and AMI

Check for the existing key pair before creating one:

```bash
ansible-playbook playbooks/check_keypair.yml
```

If required, use the key pair playbook and identify a suitable Ubuntu AMI:

```bash
ansible-playbook playbooks/keypair.yml

ansible-playbook playbooks/find_ami.yml
```

Do not recreate an existing key pair unnecessarily. AWS does not provide the original private key again.

### 7. Provision EC2 Instances and RDS

```bash
ansible-playbook playbooks/compute.yml

ansible-playbook playbooks/database.yml
```

### 8. Configure the Backend

Configure the backend application, dependencies, and database connection:

```bash
ansible-playbook playbooks/configure_backend.yml

ansible-playbook playbooks/backend_service.yml
```

### 9. Deploy the Frontend

Before deployment, configure the backend private IP in:

```text
files/frontend/cloudops.conf
```

Replace the `BACKEND_PRIVATE_IP` placeholder with the actual backend private IP address.

Then execute:

```bash
ansible-playbook playbooks/deploy_frontend.yml
```

### 10. Verify Deployment

Check Ansible connectivity:

```bash
ansible all -m ping
```

Check the backend health endpoint:

```bash
ansible backend_servers -m uri -a "url=http://127.0.0.1:5000/api/health method=GET return_content=true"
```

Check the frontend through Nginx:

```bash
ansible frontend_servers -m uri -a "url=http://127.0.0.1/api/health method=GET return_content=true"
```

Open the frontend public IP in a browser to access the application.

**Note:** These instructions describe the lab deployment workflow. A fresh deployment requires updating the example inventory, variables, credentials, AMI and backend address for the target AWS environment.

## Validation and Testing

The following functionality was tested during the project:

- AWS VPC and subnet provisioning.
- Security group configuration.
- EC2 provisioning.
- RDS MySQL provisioning.
- SSH connectivity through the frontend host to the private backend.
- Ansible connectivity to managed instances.
- Backend systemd service.
- Database connectivity.
- Frontend and backend health endpoints.
- Task creation.
- Task updates.
- Task deletion.
- Data persistence after refreshing the application.

## Security Considerations

- Database instance is deployed without public access.
- Database traffic is restricted to the backend security group.
- SSH access is restricted to the configured administrator IP on the frontend.
- Database credentials are stored outside the Git repository.
- Private SSH keys and local inventory files are excluded through `.gitignore`.
- Example configuration files contain placeholders instead of actual infrastructure details.

This is a demonstration project, not a production-hardened application. Before production use, implement authentication, HTTPS/TLS, stronger secret management, monitoring, backups, and additional application security controls.

## Cost Considerations

AWS resources may incur charges while running.

This lab uses EC2 instances, Amazon RDS storage, and other AWS networking resources.

Review your AWS resources and billing before leaving the environment running.

Delete resources when the lab is no longer required, following the correct dependency order.

## Future Improvements

- Add user authentication and authorization.
- Configure HTTPS using AWS Certificate Manager and a domain name.
- Add an Application Load Balancer.
- Introduce CloudWatch monitoring and alerts.
- Implement CI/CD automation.
- Improve infrastructure high availability.
- Add automated application tests.
- Introduce centralized logging.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Author

**GitHub:** [abhinav73-cloud](https://github.com/abhinav73-cloud)

---

If you found this project useful, feel free to explore the repository and learn from the implementation.
