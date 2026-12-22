# 개발 중단과 다시 시작하기

2026-12-23에 개발을 멈추고, 돈이 나가는 AWS 자원을 지웠다. 이 문서는 그 시점의 상태와 다시 시작하는 방법이다.

## 1. 멈춘 시점의 상태

- **코드:** 브랜치 `r1-prototype`, 마지막 기능 커밋 `f0fcb16`(F-17). GitHub `origin`에 모두 올라가 있다. 작업 중인 변경은 없다.
- **진행:** 자세한 것은 [CHECKLIST.md](CHECKLIST.md).

  | 묶음 | 상태 |
  | --- | --- |
  | R1 프로토타입 | 20개 모두 완료 |
  | 구조 정리 S-1~S-7 | 모두 완료 |
  | R2 | T4-3·T4-4·T5-4·T5-5·T6-1·T6-2, 피드백 F-1~F-17 완료. **남은 것: T5-6(일 마감), T6-3(고객 상세 타임라인), T7-3(노쇼 세부 분석)** |
  | R3·R4 | 시작 전 |

- **테스트(마지막 실행 2026-11-26):** 단위 751개, DB 통합 449개, 브라우저 51개 모두 통과.
- **시험 서버에 마지막으로 올렸던 버전:** S-7까지(`04c149a`). 그 뒤의 T4-3·T5-4·T5-5·F-15·F-16·F-17은 **한 번도 배포하지 않았다**. F-17에는 마이그레이션 `20261126000000_calendar_summary`가 있다.
- **시험 서버의 데이터:** 가짜 데이터뿐이라 백업하지 않고 서버와 함께 지웠다. 다시 만들면 시드·가짜 데이터로 새로 채운다.

## 2. 지운 것과 남은 것 (AWS 서울 리전)

**지운 것 (2026-12-23, 삭제 후 남은 것 없음을 조회로 확인)**

| 자원 | 이름·값 | 비용 |
| --- | --- | --- |
| EC2 서버 | `crm-proto` (t4g.small, Ubuntu 24.04 arm64) | 무료 사용량 안이었음 |
| 디스크 | 30GB gp3 (서버와 함께 삭제), 스냅샷 없음 | 월 약 $1.9 |
| 고정 IP | Elastic IP `43.200.133.104` | 월 약 $2.5 |
| 보안 그룹 | `crm-proto-web` (80·443을 병원·관리자·개발 서버 IP에만 허용) | 무료 |
| DNS 레코드 | `crm-gbc.com` A 레코드 | 무료 |
| 서버 역할 | IAM 역할·인스턴스 프로필 `crm-proto-ec2`(인라인 정책 `caddy-dns-challenge`) | 무료 |

함께 사라진 것: 서버의 `.env`(DB 비밀번호·암호화 키 — 서버 안에서만 만들었던 값), 서버 DB 백업(`/opt/crm/backups`), 확인 전용 계정(`check-nurse`)과 front1·admin 비밀번호. 이 PC의 `.secrets/`에 있던 시험 서버 계정 비밀번호 파일 3개도 지웠다.

**남은 것 — 사용자가 콘솔에서 정할 것**

| 자원 | 비용 | 이 PC의 접근 키로 지울 수 있나 | 권장 |
| --- | --- | --- | --- |
| Route 53 호스팅 영역 `crm-gbc.com` | 월 $0.50 | 아니오(권한 없음) | 한동안 쓰지 않으면 삭제. 다시 시작할 때 새로 만들고 도메인의 네임서버를 바꾼다(4장 3번) |
| 도메인 등록 `crm-gbc.com` | 연 $16 (2026-11 결제, 자동 갱신이면 2027-11에 다시 결제) | 아니오 | 1년 안에 다시 쓸 계획이 없으면 자동 갱신을 끈다. 끄더라도 만료일까지는 우리 도메인이다 |
| IAM 사용자 `crm-deployer`와 접근 키(`.secrets/aws/`) | 무료 | — | 다시 시작할 때 쓴다. 오래 쉬면 키를 비활성화했다가 다시 켜는 편이 안전하다 |
| GitHub 저장소 Deploy key(키 설명 `crm-proto-server`) | 무료 | — | 그 키를 가진 서버가 없어졌으므로 지운다(다시 만들 때 새 키를 등록) |
| 기본 VPC·기본 보안 그룹 | 무료 | — | 그대로 둔다 |

**콘솔에서 하는 법**

1. 호스팅 영역 삭제: AWS 콘솔 → Route 53 → 호스팅 영역 → `crm-gbc.com` 선택 → [삭제]. NS·SOA만 남아 있어 바로 지워진다.
2. 도메인 자동 갱신 끄기: Route 53 → 등록된 도메인 → `crm-gbc.com` → [자동 갱신] 끄기. (호스팅 영역을 지우면 도메인은 남지만 주소가 어디로도 연결되지 않는다.)
3. GitHub Deploy key 삭제: GitHub 저장소 `crm_plan` → Settings → Deploy keys → 프로토타입 서버용으로 등록한 키(읽기 전용, 키 끝이 `crm-proto-server`) → Delete.
4. 접근 키 비활성화(선택): IAM → 사용자 → `crm-deployer` → 보안 자격 증명 → 접근 키 → [비활성화]. 다시 시작할 때 [활성화].

## 3. 로컬 개발 다시 시작

이 개발 PC의 로컬 DB 컨테이너는 내려 두었다(데이터 `.data/postgres`는 남아 있다). 명령은 [CLAUDE.md](../CLAUDE.md) 명령어 표에 있다.

```bash
npm ci                 # 의존성 (prisma·@prisma/client 7.10.1 고정)
npm run db:up          # 로컬 PostgreSQL (127.0.0.1:54329). .env가 없으면 만든다
npm run db:deploy      # 밀린 마이그레이션 적용 (또는 npm run db:fresh: 비우고 시드·가짜 데이터까지)
npm run dev            # http://localhost:3100
npm run check && npm run test:integration && npm run test:e2e   # 모두 통과하는지 먼저 확인
```

- 시드 계정 비밀번호는 로컬 `.env`의 `SEED_STAFF_PASSWORD`다.
- 개발 서버가 화면을 1분에 수백 번 새로 읽으면 `.next/dev/cache/turbopack`을 지우고 다시 띄운다(Turbopack 캐시 문제).
- 다음 작업은 R2의 T5-6 → T6-3 → T7-3, 그리고 새 피드백(F-18~)이다. 순서와 완료 기준은 [Task.md](Task.md).

## 4. 시험 서버(AWS) 다시 만들기

예전 구성과 같은 서버를 다시 만드는 순서다. 구성의 이유와 운영 명령은 [DEPLOY.md](DEPLOY.md) 6장. 비용은 월 약 $4.5(디스크·고정 IP) + 호스팅 영역 $0.50, 서버는 무료 사용량을 넘으면 월 약 $15.
명령은 모두 이 PC, 저장소 폴더에서 `export AWS_SHARED_CREDENTIALS_FILE=$PWD/.secrets/aws/credentials AWS_CONFIG_FILE=$PWD/.secrets/aws/config AWS_PROFILE=crm` 뒤에 실행한다(리전 ap-northeast-2).

1. **서버 역할** `crm-proto-ec2`: EC2가 맡는 역할을 만들고 `AmazonSSMManagedInstanceCore`를 붙인다. 인라인 정책 `caddy-dns-challenge`로 `infra/prototype/instance-role-dns-policy.json`(이 도메인의 Route 53 레코드 쓰기)을 넣는다. 같은 이름의 인스턴스 프로필을 만들어 역할을 넣는다. (`crm-deployer` 정책 `infra/prototype/iam-policy.json`이 이 이름의 역할만 만들게 허용한다.)
2. **보안 그룹** `crm-proto-web`: 들어오는 규칙은 TCP 80·443만, 병원 IP·관리자 IP·(필요하면) 개발 서버 IP를 /32로. 22(SSH)는 열지 않는다. IP 추가·삭제 명령은 DEPLOY.md 6장.
3. **DNS:** 호스팅 영역을 지웠다면 Route 53에서 `crm-gbc.com` 호스팅 영역을 새로 만들고, 등록된 도메인의 네임서버를 새 영역의 NS 4개로 바꾼다(콘솔: 등록된 도메인 → 네임서버 편집). 반영까지 몇 시간 걸릴 수 있다.
4. **서버 만들기:** Ubuntu 24.04 arm64 AMI(SSM 공개 파라미터 `/aws/service/canonical/ubuntu/server/24.04/stable/current/arm64/hvm/ebs-gp3/ami-id`)로 아래처럼 만든다. 첫 부팅 스크립트 `infra/prototype/user-data.sh`가 Docker·스왑·GitHub 배포 키를 준비한다.

   ```bash
   aws ec2 run-instances --image-id $AMI --instance-type t4g.small \
     --security-group-ids <crm-proto-web id> --iam-instance-profile Name=crm-proto-ec2 \
     --user-data file://infra/prototype/user-data.sh \
     --metadata-options HttpTokens=required,HttpPutResponseHopLimit=2,HttpEndpoint=enabled \
     --block-device-mappings 'DeviceName=/dev/sda1,Ebs={VolumeSize=30,VolumeType=gp3,Encrypted=true,DeleteOnTermination=true}' \
     --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=crm-proto},{Key=project,Value=crm-proto}]' 'ResourceType=volume,Tags=[{Key=project,Value=crm-proto}]'
   ```

5. **고정 IP:** Elastic IP를 받아 서버에 붙이고, Route 53에 `crm-gbc.com` A 레코드(그 IP, TTL 300)를 만든다.
6. **GitHub 배포 키:** `infra/prototype/ssm-run.sh 'cat /root/.ssh/crm_deploy.pub'`로 공개키를 꺼내, 저장소 Settings → Deploy keys에 읽기 전용으로 등록한다(이름 `crm-proto-server`).
7. **코드와 비밀값:** SSM으로 `/opt/crm`에 `git clone -b r1-prototype git@github.com:lneilkk/crm_plan.git app`. `/opt/crm/app/.env`(root, 600)는 **서버 안에서** 무작위 값으로 만든다 — 변수: `COMPOSE_PROJECT_NAME=crm_prod`, `POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PASSWORD`, `PII_ENC_KEY`·`PII_HMAC_KEY`(각 `openssl rand -base64 32`), `APP_PORT=3100`, `TRUSTED_PROXY_HOPS=1`, `SEED_STAFF_PASSWORD`, `FAKE_DATA_ALLOWED=true`. 비밀값을 이 PC나 저장소에 쓰지 않는다(절대 규칙 2). 목록은 `.env.example`.
8. **띄우기:** `docker compose -f docker-compose.prod.yml up -d --build`(마이그레이션이 먼저 돈다) → 시드 `docker compose -f docker-compose.prod.yml run --rm migrate prisma db seed`(시험 계정 6개, 비밀번호는 서버 `.env`의 `SEED_STAFF_PASSWORD`) → 필요하면 가짜 데이터. HTTPS는 `docker compose -p crm_proxy -f infra/prototype/docker-compose.caddy.yml up -d --build`(Caddy가 Route 53 DNS 인증으로 인증서를 받는다).
9. **확인:** 허용한 IP에서 `https://crm-gbc.com/api/health`가 200. 역할별로 로그인해 메뉴·첫 화면 확인. 배포 전후 비교 방법은 DEPLOY.md 6장(백업 `infra/prototype/db-backup.sh`, 시드를 다시 돌리지 않기).

이후 업데이트는 DEPLOY.md 6장 '업데이트' 그대로다(백업 → `git pull` → `up -d --build`).

## 5. 다시 시작할 때 잊지 말 것

- 실제 환자 데이터는 R3 보안 게이트를 통과하기 전까지 어떤 환경에도 넣지 않는다(절대 규칙 1).
- R3 시작 전: 시험 서버의 확인 전용 계정은 서버와 함께 사라졌다. 새 시험 서버에서 확인 전용 계정을 다시 만들었다면 R3 전에 지운다(CHECKLIST R3 절 맨 위).
- 접근 키(`.secrets/aws/`)는 git에 올라가지 않는다. 이 PC를 옮기면 키도 따로 옮기거나 새로 만든다.
