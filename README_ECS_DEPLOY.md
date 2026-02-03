# Deploy em ECS (Fargate) — passo a passo

Resumo dos passos:

- Criar repositório ECR
- Build da imagem Docker localmente e push para ECR
- Registrar task definition no ECS (usando `ecs-task-def.json`)
- Criar cluster e service Fargate (com ALB ou assignPublicIp)

Exemplo de comandos (substitua variáveis em MAIÚSCULAS):

1. Criar repositório ECR

```bash
aws ecr create-repository --repository-name REPO_NAME --region REGION
```

2. Autenticar Docker no ECR

```bash
aws ecr get-login-password --region REGION | docker login --username AWS --password-stdin AWS_ACCOUNT_ID.dkr.ecr.REGION.amazonaws.com
```

3. Build e push da imagem

```bash
# a partir da raiz do repo
docker build -t REPO_NAME:latest -f web/Dockerfile .
docker tag REPO_NAME:latest AWS_ACCOUNT_ID.dkr.ecr.REGION.amazonaws.com/REPO_NAME:latest
docker push AWS_ACCOUNT_ID.dkr.ecr.REGION.amazonaws.com/REPO_NAME:latest
```

4. Atualize `ecs-task-def.json` com o nome do repositório (substitua <AWS_ACCOUNT_ID>, <REGION>, <REPO_NAME>) e registre a task:

```bash
aws ecs register-task-definition --cli-input-json file://ecs-task-def.json
```

5. Criar cluster (se necessário)

```bash
aws ecs create-cluster --cluster-name CLUSTER_NAME
```

6. Criar service Fargate (exemplo com network config pública — substitua subnets/security groups):

```bash
aws ecs create-service \
  --cluster CLUSTER_NAME \
  --service-name SERVICE_NAME \
  --task-definition sistema-logistica-task \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-aaaa,subnet-bbbb],securityGroups=[sg-xxxx],assignPublicIp=ENABLED}"
```

Observações:

- Para expor via ALB, crie um Target Group e Listener e especifique `--load-balancers` no `create-service` apontando para o target group ARN e container name/port.
- Configure variáveis de ambiente sensíveis (ex.: DB, JWT) como secrets no Parameter Store/Secrets Manager e passe via `environment` ou configure um `secrets` mapping na task definition.
- Verifique logs em CloudWatch Logs no grupo `/ecs/sistema-logistica` (conforme `ecs-task-def.json`).

Se quiser, eu atualizo automaticamente `ecs-task-def.json` com seus valores (`AWS_ACCOUNT_ID`, `REGION`, `REPO_NAME`) se você fornecer eles agora.
